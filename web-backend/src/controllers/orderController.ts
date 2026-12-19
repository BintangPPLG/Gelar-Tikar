import { Response } from 'express';
import { dbRepository, Order, OrderError, MAX_PER_ORDER } from '../services/store.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { midtrans } from '../services/midtrans.js';
import { FieldErrors, firstError, normPhone, validateOrder, validatePaymentConfirm } from '../utils/validation.js';

/** Balasan 422 dengan pesan per kolom, supaya web/mobile bisa menandai kolom yang salah. */
export function invalid(res: Response, errors: FieldErrors) {
  res.status(422).json({ success: false, message: firstError(errors), errors });
}

const actorOf = (req: AuthenticatedRequest) => ({ id: req.user?.userId ?? null, name: req.user?.name ?? null, role: req.user?.role ?? 'customer' }) as const;

/** Pesanan milik pengguna yang sedang login (admin boleh melihat semua). */
async function ownOrder(req: AuthenticatedRequest): Promise<Order | null> {
  const order = await dbRepository.getOrderByCode(String(req.params.code).toUpperCase());
  if (!order) return null;
  const isOwner = order.user_id === req.user?.userId || order.customer_email === req.user?.email;
  return isOwner || req.user?.role === 'admin' ? order : null;
}

function fail(res: Response, error: any, fallback: string) {
  if (error instanceof OrderError) {
    res.status(409).json({ success: false, message: error.message });
    return;
  }
  console.error(`[${fallback}]`, error);
  res.status(500).json({ success: false, message: fallback });
}

export const orderController = {
  // POST /api/orders — pembeli membuat booking (status awal: pending)
  async create(req: AuthenticatedRequest, res: Response) {
    try {
      const errors = validateOrder(req.body, MAX_PER_ORDER);
      if (Object.keys(errors).length) return invalid(res, errors);
      const b = req.body;
      const order = await dbRepository.createOrder(
        {
          user_id: req.user!.userId,
          event_id: Number(b.event_id),
          customer_name: String(b.customer_name).trim(),
          customer_email: req.user!.email, // selalu email akun, bukan dari input
          customer_phone: normPhone(b.customer_phone),
          customer_id_card: b.customer_id_card ? String(b.customer_id_card).trim() : '',
          tier_id: Number(b.tier_id),
          quantity: Number(b.quantity),
          payment_method: b.payment_method,
          // Aplikasi mobile mengirim header X-Client: mobile, supaya panitia tahu asal pesanan.
          channel: String(req.headers['x-client'] || '').toLowerCase() === 'mobile' ? 'mobile' : 'web',
        },
        actorOf(req)
      );

      res.status(201).json({ success: true, message: 'Pesanan dibuat. Selesaikan pembayaran dalam 24 jam.', data: order });
    } catch (error: any) {
      fail(res, error, 'Gagal membuat pesanan tiket.');
    }
  },

  // GET /api/orders — riwayat booking milik akun
  async getMyOrders(req: AuthenticatedRequest, res: Response) {
    try {
      await dbRepository.expireOverdue();
      const orders = await dbRepository.getOrdersByUserOrEmail(req.user?.userId || null, req.user?.email || '');
      res.json({ success: true, count: orders.length, data: orders });
    } catch (error: any) {
      fail(res, error, 'Gagal mengambil riwayat pesanan.');
    }
  },

  // GET /api/orders/:code
  async getByCode(req: AuthenticatedRequest, res: Response) {
    try {
      await dbRepository.expireOverdue();
      const order = await ownOrder(req);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }
      res.json({ success: true, data: order });
    } catch (error: any) {
      fail(res, error, 'Gagal memuat detail pesanan.');
    }
  },

  // POST /api/orders/:code/confirm — pembeli konfirmasi sudah transfer (pending → waiting_verification)
  async confirmPayment(req: AuthenticatedRequest, res: Response) {
    try {
      await dbRepository.expireOverdue();
      const order = await ownOrder(req);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }
      if (midtrans.enabled && order.payment?.payment_method !== 'bank_transfer') {
        res.status(409).json({ success: false, message: 'Pesanan QRIS/Virtual Account dibayar lewat Midtrans dan terverifikasi otomatis.' });
        return;
      }
      const errors = validatePaymentConfirm(req.body, Number(order.total_amount));
      if (Object.keys(errors).length) return invalid(res, errors);

      const updated = await dbRepository.confirmPayment(order.id, { name: String(req.body.sender_name).trim(), bank: req.body.sender_bank }, actorOf(req));
      res.json({ success: true, message: 'Konfirmasi diterima. Panitia akan memeriksa pembayaranmu paling lambat 1×24 jam.', data: updated });
    } catch (error: any) {
      fail(res, error, 'Gagal mengirim konfirmasi pembayaran.');
    }
  },

  // POST /api/orders/:code/cancel — pembeli membatalkan pesanan yang belum dibayar
  async cancel(req: AuthenticatedRequest, res: Response) {
    try {
      const order = await ownOrder(req);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 200) : '';
      const updated = await dbRepository.cancelOrder(order.id, actorOf(req), reason);
      res.json({ success: true, message: 'Pesanan dibatalkan. Kuota tiket dikembalikan.', data: updated });
    } catch (error: any) {
      fail(res, error, 'Gagal membatalkan pesanan.');
    }
  },
};
