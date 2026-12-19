import { Request, Response } from 'express';
import { dbRepository, OrderError, ROLES, Role } from '../services/store.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const adminController = {
  // GET /api/admin/dashboard
  async getDashboard(req: Request, res: Response) {
    try {
      await dbRepository.expireOverdue();
      const metrics = await dbRepository.getDashboardMetrics();
      res.json({ success: true, data: metrics });
    } catch (error: any) {
      console.error('[Admin Dashboard Error]:', error);
      res.status(500).json({ success: false, message: 'Gagal memuat metrik dashboard admin.' });
    }
  },

  // GET /api/admin/orders
  async getAllOrders(req: Request, res: Response) {
    try {
      await dbRepository.expireOverdue();
      const orders = await dbRepository.getAllOrders();
      res.json({ success: true, count: orders.length, data: orders });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memuat daftar pesanan admin.' });
    }
  },

  // PATCH /api/admin/orders/:id/verify — waiting_verification → paid / rejected
  async verifyOrder(req: AuthenticatedRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      const { status, note } = req.body; // status: 'verified' | 'rejected'

      if (!status || !['verified', 'rejected'].includes(status)) {
        res.status(422).json({ success: false, message: 'Status verifikasi harus "verified" atau "rejected".' });
        return;
      }
      const reason = typeof note === 'string' ? note.trim() : '';
      if (status === 'rejected' && reason.length < 5) {
        res.status(422).json({ success: false, message: 'Tulis alasan penolakan (minimal 5 karakter) supaya pembeli tahu.', errors: { note: 'Alasan penolakan wajib diisi.' } });
        return;
      }

      const order = await dbRepository.verifyPayment(id, status, { id: req.user?.userId, name: req.user?.name, role: 'admin' }, reason || undefined);
      if (!order) {
        res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
        return;
      }

      res.json({
        success: true,
        message: status === 'verified' ? 'Pembayaran disetujui. E-tiket pembeli sekarang aktif.' : 'Pembayaran ditolak. Kuota tiket dikembalikan.',
        data: order,
      });
    } catch (error: any) {
      if (error instanceof OrderError) {
        res.status(409).json({ success: false, message: error.message });
        return;
      }
      res.status(500).json({ success: false, message: 'Gagal memproses verifikasi pesanan.' });
    }
  },

  // GET /api/admin/users
  async getUsers(req: Request, res: Response) {
    try {
      res.json({ success: true, data: await dbRepository.getAllUsers() });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memuat daftar pengguna.' });
    }
  },

  // PATCH /api/admin/users/:id/role
  async setRole(req: AuthenticatedRequest, res: Response) {
    try {
      const id = Number(req.params.id);
      const role = req.body?.role as Role;
      if (!ROLES.includes(role)) {
        res.status(422).json({ success: false, message: 'Peran harus customer, staff, atau admin.' });
        return;
      }
      if (id === req.user?.userId && role !== 'admin') {
        res.status(409).json({ success: false, message: 'Kamu tidak bisa menurunkan peran akunmu sendiri.' });
        return;
      }
      const target = await dbRepository.getUserById(id);
      if (!target) {
        res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
        return;
      }
      if (target.role === 'admin' && role !== 'admin' && (await dbRepository.countAdmins()) <= 1) {
        res.status(409).json({ success: false, message: 'Minimal harus ada satu admin.' });
        return;
      }
      const user = await dbRepository.updateUserRole(id, role);
      res.json({ success: true, message: `Peran ${user?.name} sekarang: ${role}.`, data: user });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal mengubah peran pengguna.' });
    }
  },
};
