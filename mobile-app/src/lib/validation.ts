// Aturan validasi formulir di aplikasi mobile. Sama persis dengan server (web-backend/src/utils/validation.ts)
// server tetap memeriksa ulang, jadi validasi di sini hanya supaya pengguna langsung tahu kolom yang salah.

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const NAME_RE = /^[A-Za-zÀ-ÿ' .-]+$/;
const PHONE_RE = /^(08|\+628|628)\d{8,12}$/;

export const normPhone = (v: string) => v.replace(/[\s-]/g, '');

export function checkName(v: string, label = 'Nama'): string | null {
  const s = v.trim();
  if (!s) return `${label} wajib diisi.`;
  if (s.length < 3) return `${label} minimal 3 huruf.`;
  if (s.length > 100) return `${label} maksimal 100 karakter.`;
  if (!NAME_RE.test(s)) return `${label} hanya boleh berisi huruf, spasi, titik, dan tanda petik.`;
  return null;
}

export function checkEmail(v: string): string | null {
  const s = v.trim();
  if (!s) return 'Email wajib diisi.';
  if (s.length > 150 || !EMAIL_RE.test(s)) return 'Format email tidak valid. Contoh: nama@gmail.com.';
  return null;
}

export function checkPhone(v: string, required = true): string | null {
  const s = normPhone(v);
  if (!s) return required ? 'Nomor HP wajib diisi.' : null;
  if (!PHONE_RE.test(s)) return 'Nomor HP diawali 08 atau +628, total 10 sampai 14 angka. Contoh: 081234567890.';
  return null;
}

export function checkPassword(v: string): string | null {
  if (!v) return 'Password wajib diisi.';
  if (v.length < 8) return 'Password minimal 8 karakter.';
  if (v.length > 72) return 'Password maksimal 72 karakter.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Password harus berisi huruf dan angka.';
  return null;
}

export function checkIdCard(v: string): string | null {
  if (!v.trim()) return null;
  if (!/^\d{8,16}$/.test(v.trim())) return 'Nomor KTP / kartu pelajar berisi 8 sampai 16 angka, atau kosongkan.';
  return null;
}

/** Kekuatan password sederhana untuk indikator di form daftar (0–4). */
export function passwordStrength(v: string) {
  let n = 0;
  if (v.length >= 8) n++;
  if (/[A-Za-z]/.test(v) && /\d/.test(v)) n++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) n++;
  return n;
}

export const BANKS = ['BCA', 'BNI', 'BRI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Lainnya'] as const;

/** Membuang kolom yang tidak bermasalah. */
export function collect(entries: Record<string, string | null>): FieldErrors {
  const out: FieldErrors = {};
  for (const [k, v] of Object.entries(entries)) if (v) out[k] = v;
  return out;
}
