import { Request, Response } from 'express';
import { dbRepository, OrderError } from '../services/store.js';
import { validateTier } from '../utils/validation.js';
import { invalid } from './orderController.js';

export const ticketController = {
  // GET /api/tickets?event_id=1
  async getAll(req: Request, res: Response) {
    try {
      const eventId = req.query.event_id ? Number(req.query.event_id) : undefined;
      const tiers = eventId ? await dbRepository.getTiersByEventId(eventId) : await dbRepository.getAllTiers();
      res.json({ success: true, data: tiers });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memuat kategori tiket.' });
    }
  },

  // POST /api/tickets (Admin Only)
  async create(req: Request, res: Response) {
    try {
      const { event_id, name, price, total_quota, description, perks_json, status } = req.body;
      const errors = validateTier(req.body);
      if (!(Number(event_id) > 0) || !(await dbRepository.getEventByIdOrSlug(Number(event_id)))) errors.event_id = 'Acara tidak ditemukan.';
      if (Object.keys(errors).length) return invalid(res, errors);
      const newTier = await dbRepository.createTier({
        event_id: Number(event_id),
        name: String(name).trim(),
        price: Number(price),
        total_quota: Number(total_quota),
        description: description || '',
        perks_json: perks_json || [],
        status: status || 'active',
      });
      res.status(201).json({ success: true, message: 'Kategori tiket berhasil ditambahkan.', data: newTier });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal membuat kategori tiket.' });
    }
  },

  // PATCH /api/tickets/:id (Admin Only)
  async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const errors = validateTier(req.body, true);
      if (Object.keys(errors).length) return invalid(res, errors);
      const current = (await dbRepository.getAllTiers()).find((x) => x.id === id);
      if (current && req.body.total_quota !== undefined && Number(req.body.total_quota) < current.sold_count) {
        return invalid(res, { total_quota: `Kuota tidak boleh kurang dari tiket yang sudah terjual (${current.sold_count}).` });
      }
      const { name, price, total_quota, status } = req.body;
      const updated = await dbRepository.updateTier(id, {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(price !== undefined && { price: Number(price) }),
        ...(total_quota !== undefined && { total_quota: Number(total_quota) }),
        ...(status !== undefined && { status }),
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Kategori tiket tidak ditemukan.' });
        return;
      }
      res.json({ success: true, message: 'Kategori tiket berhasil diperbarui.', data: updated });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Gagal memperbarui tiket.' });
    }
  },

  // DELETE /api/tickets/:id
  async delete(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await dbRepository.deleteTier(id);
      res.json({ success: true, message: 'Kategori tiket berhasil dihapus.' });
    } catch (error: any) {
      if (error instanceof OrderError) {
        res.status(400).json({ success: false, message: error.message });
        return;
      }
      res.status(500).json({ success: false, message: 'Gagal menghapus tiket.' });
    }
  },
};
