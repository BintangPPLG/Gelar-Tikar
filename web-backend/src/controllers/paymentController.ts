import { Request, Response } from 'express';
import { dbRepository, Order } from '../services/store.js';
import { midtrans } from '../services/midtrans.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

async function ownOrder(req: AuthenticatedRequest): Promise<Order | null> {
  const order = await dbRepository.getOrderByCode(String(req.params.code));
  const isOwner = order && (order.user_id === req.user?.userId || order.customer_email === req.user?.email);
  return order && (isOwner || req.user?.role === 'admin') ? order : null;
}

/** Token Snap berbentuk UUID; referensi simulasi lama (QRIS-…/8808 …) bukan token. */
const isSnapToken = (ref?: string) => !!ref && /^[0-9a-f-]{36}$/i.test(ref);

export const paymentController = {
  // GET /api/payments/config — dibaca frontend untuk memuat snap.js
  config(req: Request, res: Response) {
    res.json({ success: true, data: midtrans.publicConfig() });
  },

  // POST /api/orders/:code/pay — buat (atau pakai ulang) token Snap
  async pay(req: AuthenticatedRequest, res: Response) {
    try {
      if (!midtrans.enabled) {
        res.status(503).json({ success: false, message: 'Midtrans belum diatur di server (.env).' });
        return;
      }
      const order = await ownOrder(req);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }
      if (order.status !== 'pending') {
        res.status(400).json({ success: false, message: 'Pesanan ini sudah tidak menunggu pembayaran.' });
        return;
      }
      let token = order.payment?.payment_reference;
      if (!isSnapToken(token)) {
        token = (await midtrans.createSnap(order)).token;
        await dbRepository.setPaymentReference(order.id, token);
      }
      res.json({ success: true, data: { token } });
    } catch (error: any) {
      console.error('[Midtrans Pay Error]:', error);
      res.status(502).json({ success: false, message: error.message || 'Gagal menghubungi Midtrans.' });
    }
  },

  // POST /api/orders/:code/sync — tanya status ke Midtrans (jalan juga di localhost tanpa webhook)
  async sync(req: AuthenticatedRequest, res: Response) {
    try {
      let order = await ownOrder(req);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }
      if (midtrans.enabled && order.status === 'pending' && isSnapToken(order.payment?.payment_reference)) {
        const decision = await midtrans.checkStatus(order.order_code);
        if (decision) order = (await dbRepository.applyGatewayResult(order.order_code, decision)) || order;
      }
      res.json({ success: true, data: order });
    } catch (error: any) {
      console.error('[Midtrans Sync Error]:', error);
      res.status(502).json({ success: false, message: 'Gagal memeriksa status pembayaran.' });
    }
  },

  // POST /api/payments/midtrans/notification — webhook dari Midtrans (butuh URL publik, mis. ngrok)
  async notification(req: Request, res: Response) {
    try {
      const n = req.body;
      if (!midtrans.validSignature(n)) {
        res.status(403).json({ success: false, message: 'Signature tidak valid.' });
        return;
      }
      // Isi notifikasi tidak dipercaya mentah-mentah: status ditanyakan ulang ke Midtrans.
      const decision = await midtrans.checkStatus(String(n.order_id));
      if (decision) await dbRepository.applyGatewayResult(String(n.order_id), decision);
      res.json({ success: true });
    } catch (error: any) {
      console.error('[Midtrans Notification Error]:', error);
      res.status(500).json({ success: false });
    }
  },
};
