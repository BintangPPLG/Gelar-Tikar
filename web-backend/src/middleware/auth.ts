import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { dbRepository } from '../services/store.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'gelar_tikar_dev_secret';

export interface TokenPayload {
  userId: number;
  name: string;
  email: string;
  role: 'admin' | 'staff' | 'customer';
}

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Autentikasi dibutuhkan. Token tidak ditemukan.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const payload = verifyToken(token);

  if (!payload) {
    res.status(401).json({ success: false, message: 'Token tidak valid atau telah kedaluwarsa.' });
    return;
  }

  req.user = payload;
  next();
}

export function optionalAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const payload = verifyToken(token);
    if (payload) {
      req.user = payload;
    }
  }
  next();
}

export function adminOnlyMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireRole('admin')(req, res, next);
}

/**
 * Membatasi rute untuk peran tertentu.
 *  - customer : pembeli (memesan, membayar, membatalkan, melihat e-tiket)
 *  - staff    : petugas gerbang (check-in tiket)
 *  - admin    : panitia (verifikasi pembayaran, kelola acara/tiket/band/pengguna, juga bisa check-in)
 */
export function requireRole(...roles: TokenPayload['role'][]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    authMiddleware(req, res, async () => {
      try {
        // Peran dibaca ulang dari database, jadi perubahan peran oleh admin langsung berlaku.
        const fresh = req.user ? await dbRepository.getUserById(req.user.userId) : null;
        if (!fresh || !roles.includes(fresh.role)) {
          res.status(403).json({ success: false, message: 'Akses ditolak. Peran akunmu tidak boleh memakai fitur ini.' });
          return;
        }
        req.user = { ...req.user!, role: fresh.role, name: fresh.name };
        next();
      } catch (e) {
        next(e);
      }
    });
  };
}
