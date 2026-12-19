import { Response } from 'express';
import { dbRepository, OrderError } from '../services/store.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

const CODE_RE = /^GT-[A-Z0-9-]{6,20}$/;

/** Fitur petugas gerbang (peran staff, admin juga boleh). */
export const staffController = {
  // GET /api/staff/tickets/:code — cek tiket sebelum check-in
  async lookup(req: AuthenticatedRequest, res: Response) {
    try {
      const code = String(req.params.code || '').trim().toUpperCase();
      if (!CODE_RE.test(code)) {
        res.status(422).json({ success: false, message: 'Format kode tidak dikenal. Contoh: GT-JKT-7K2M9Q-1 atau GT-7K2M9Q.' });
        return;
      }
      const order = await dbRepository.findByTicketOrOrderCode(code);
      if (!order) {
        res.status(404).json({ success: false, message: 'Tiket tidak ditemukan. Periksa kembali kodenya.' });
        return;
      }
      res.json({ success: true, data: order });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memeriksa tiket.' });
    }
  },

  // POST /api/staff/checkin { code } — paid → completed
  async checkIn(req: AuthenticatedRequest, res: Response) {
    try {
      const code = String(req.body?.code || '').trim().toUpperCase();
      if (!CODE_RE.test(code)) {
        res.status(422).json({ success: false, message: 'Format kode tidak dikenal. Contoh: GT-JKT-7K2M9Q-1 atau GT-7K2M9Q.' });
        return;
      }
      const order = await dbRepository.checkIn(code, { id: req.user?.userId, name: req.user?.name, role: req.user?.role || 'staff' });
      if (!order) {
        res.status(404).json({ success: false, message: 'Tiket tidak ditemukan. Periksa kembali kodenya.' });
        return;
      }
      const qty = order.items?.reduce((s, i) => s + Number(i.quantity), 0) || 0;
      res.json({ success: true, message: `Check-in berhasil. Berikan ${qty} gelang kepada ${order.customer_name}.`, data: order });
    } catch (error: any) {
      if (error instanceof OrderError) {
        res.status(409).json({ success: false, message: error.message });
        return;
      }
      console.error('[Check-in Error]:', error);
      res.status(500).json({ success: false, message: 'Gagal melakukan check-in.' });
    }
  },

  // GET /api/staff/checkins — daftar check-in terbaru
  async recent(req: AuthenticatedRequest, res: Response) {
    try {
      res.json({ success: true, data: await dbRepository.recentCheckIns(30) });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memuat riwayat check-in.' });
    }
  },
};
