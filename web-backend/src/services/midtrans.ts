import crypto from 'crypto';
import dotenv from 'dotenv';
import type { Order } from './store.js';

dotenv.config();

/**
 * Midtrans Snap tanpa library tambahan: cukup fetch ke REST API Midtrans.
 * Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di .env (Dashboard Sandbox → Settings → Access Keys).
 */
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY || '';
const CLIENT_KEY = process.env.MIDTRANS_CLIENT_KEY || '';
const IS_PRODUCTION = process.env.MIDTRANS_IS_PRODUCTION === 'true';

const SNAP_API = IS_PRODUCTION ? 'https://app.midtrans.com/snap/v1/transactions' : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
const CORE_API = IS_PRODUCTION ? 'https://api.midtrans.com/v2' : 'https://api.sandbox.midtrans.com/v2';
const SNAP_JS = IS_PRODUCTION ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';

const authHeader = () => 'Basic ' + Buffer.from(SERVER_KEY + ':').toString('base64');

export const midtrans = {
  enabled: Boolean(SERVER_KEY && CLIENT_KEY),

  publicConfig() {
    return { enabled: this.enabled, client_key: CLIENT_KEY, snap_url: SNAP_JS, is_production: IS_PRODUCTION };
  },

  /** Membuat transaksi Snap. Nomor pesanan Gelar Tikar dipakai sebagai order_id Midtrans. */
  async createSnap(order: Order): Promise<{ token: string; redirect_url: string }> {
    const method = order.payment?.payment_method;
    const enabled_payments =
      method === 'virtual_account'
        ? ['bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'cimb_va', 'other_va']
        : ['other_qris', 'gopay', 'shopeepay'];

    const res = await fetch(SNAP_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: authHeader() },
      body: JSON.stringify({
        transaction_details: { order_id: order.order_code, gross_amount: Math.round(order.total_amount) },
        customer_details: { first_name: order.customer_name, email: order.customer_email, phone: order.customer_phone },
        enabled_payments,
        expiry: { unit: 'hours', duration: 24 },
      }),
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok || !body.token) {
      throw new Error(`Midtrans menolak transaksi: ${(body.error_messages || [res.statusText]).join('; ')}`);
    }
    return { token: body.token, redirect_url: body.redirect_url };
  },

  /**
   * Menanyakan status transaksi ke Midtrans lalu menerjemahkannya:
   * "verified" (lunas), "rejected" (gagal/kedaluwarsa/dibatalkan), atau null (belum dibayar / belum ada).
   */
  async checkStatus(orderCode: string): Promise<'verified' | 'rejected' | null> {
    const res = await fetch(`${CORE_API}/${encodeURIComponent(orderCode)}/status`, {
      headers: { Accept: 'application/json', Authorization: authHeader() },
    });
    const s: any = await res.json().catch(() => ({}));
    // status_code 404 = pembeli belum memilih metode di Snap, transaksi belum terbentuk.
    if (!s.transaction_status) return null;
    if (s.transaction_status === 'settlement') return 'verified';
    if (s.transaction_status === 'capture') return s.fraud_status === 'accept' ? 'verified' : null;
    if (['deny', 'cancel', 'expire', 'failure'].includes(s.transaction_status)) return 'rejected';
    return null;
  },

  /** Cek tanda tangan notifikasi: SHA512(order_id + status_code + gross_amount + server_key). */
  validSignature(n: any): boolean {
    if (!n?.signature_key) return false;
    const expected = crypto
      .createHash('sha512')
      .update(`${n.order_id}${n.status_code}${n.gross_amount}${SERVER_KEY}`)
      .digest('hex');
    return expected === n.signature_key;
  },
};
