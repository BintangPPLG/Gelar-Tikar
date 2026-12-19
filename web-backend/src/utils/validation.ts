// Aturan validasi input. Aturan yang sama dipakai di web (web-frontend/src/lib/validation.ts)
// dan aplikasi mobile (mobile-app/src/validation.ts), supaya pesan error di semua tempat seragam.
// Server tetap memeriksa ulang semuanya: validasi di sisi pengguna hanya untuk kenyamanan.

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const NAME_RE = /^[A-Za-zÀ-ÿ' .-]+$/;
const PHONE_RE = /^(08|\+628|628)\d{8,12}$/;

export const normPhone = (v: unknown) => String(v ?? '').replace(/[\s-]/g, '');
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export function checkName(v: unknown, label = 'Nama'): string | null {
  const s = str(v);
  if (!s) return `${label} wajib diisi.`;
  if (s.length < 3) return `${label} minimal 3 huruf.`;
  if (s.length > 100) return `${label} maksimal 100 karakter.`;
  if (!NAME_RE.test(s)) return `${label} hanya boleh berisi huruf, spasi, titik, dan tanda petik.`;
  return null;
}

export function checkEmail(v: unknown): string | null {
  const s = str(v);
  if (!s) return 'Email wajib diisi.';
  if (s.length > 150 || !EMAIL_RE.test(s)) return 'Format email tidak valid. Contoh: nama@gmail.com.';
  return null;
}

export function checkPhone(v: unknown, required = true): string | null {
  const s = normPhone(v);
  if (!s) return required ? 'Nomor HP wajib diisi.' : null;
  if (!PHONE_RE.test(s)) return 'Nomor HP diawali 08 atau +628, total 10 sampai 14 angka. Contoh: 081234567890.';
  return null;
}

export function checkPassword(v: unknown): string | null {
  const s = typeof v === 'string' ? v : '';
  if (!s) return 'Password wajib diisi.';
  if (s.length < 8) return 'Password minimal 8 karakter.';
  if (s.length > 72) return 'Password maksimal 72 karakter.';
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return 'Password harus berisi huruf dan angka.';
  return null;
}

export function checkIdCard(v: unknown): string | null {
  const s = str(v);
  if (!s) return null; // opsional
  if (!/^\d{8,16}$/.test(s)) return 'Nomor KTP / kartu pelajar berisi 8 sampai 16 angka, atau kosongkan.';
  return null;
}

function collect(entries: [string, string | null][]): FieldErrors {
  const out: FieldErrors = {};
  for (const [k, msg] of entries) if (msg) out[k] = msg;
  return out;
}

export function validateRegister(b: any): FieldErrors {
  return collect([
    ['name', checkName(b?.name)],
    ['email', checkEmail(b?.email)],
    ['phone', checkPhone(b?.phone, false)],
    ['password', checkPassword(b?.password)],
  ]);
}

export function validateLogin(b: any): FieldErrors {
  return collect([
    ['email', checkEmail(b?.email)],
    ['password', typeof b?.password === 'string' && b.password ? null : 'Password wajib diisi.'],
  ]);
}

export const PAYMENT_METHODS = ['qris', 'virtual_account', 'bank_transfer'] as const;

export function validateOrder(b: any, maxPerOrder: number): FieldErrors {
  const qty = Number(b?.quantity);
  return collect([
    ['event_id', Number.isInteger(Number(b?.event_id)) && Number(b?.event_id) > 0 ? null : 'Acara tidak valid.'],
    ['tier_id', Number.isInteger(Number(b?.tier_id)) && Number(b?.tier_id) > 0 ? null : 'Kategori tiket tidak valid.'],
    ['quantity', Number.isInteger(qty) && qty >= 1 && qty <= maxPerOrder ? null : `Jumlah tiket 1 sampai ${maxPerOrder} per pesanan.`],
    ['customer_name', checkName(b?.customer_name, 'Nama pemegang tiket')],
    ['customer_phone', checkPhone(b?.customer_phone)],
    ['customer_id_card', checkIdCard(b?.customer_id_card)],
    ['payment_method', PAYMENT_METHODS.includes(b?.payment_method) ? null : 'Pilih cara bayar: QRIS, Virtual Account, atau Transfer bank.'],
  ]);
}

export const BANKS = ['BCA', 'BNI', 'BRI', 'Mandiri', 'BSI', 'CIMB Niaga', 'Permata', 'Lainnya'] as const;

export function validatePaymentConfirm(b: any, total: number): FieldErrors {
  const amount = Number(b?.amount);
  return collect([
    ['sender_name', checkName(b?.sender_name, 'Nama pemilik rekening')],
    ['sender_bank', BANKS.includes(b?.sender_bank) ? null : 'Pilih bank pengirim.'],
    ['amount', Number.isFinite(amount) && amount === total ? null : `Nominal harus tepat ${total.toLocaleString('id-ID')} (sesuai total pesanan).`],
  ]);
}

export function validateTier(b: any, partial = false): FieldErrors {
  const has = (k: string) => b?.[k] !== undefined;
  const price = Number(b?.price);
  const quota = Number(b?.total_quota);
  return collect([
    ['name', !partial || has('name') ? (str(b?.name).length >= 3 ? null : 'Nama kategori minimal 3 huruf.') : null],
    ['price', !partial || has('price') ? (Number.isInteger(price) && price >= 1000 ? null : 'Harga minimal Rp1.000 dan berupa angka bulat.') : null],
    ['total_quota', !partial || has('total_quota') ? (Number.isInteger(quota) && quota >= 1 && quota <= 100000 ? null : 'Kuota 1 sampai 100.000.') : null],
    ['status', has('status') && !['active', 'closed', 'sold_out'].includes(b.status) ? 'Status kategori tidak dikenal.' : null],
  ]);
}

export function validateEvent(b: any): FieldErrors {
  const start = Date.parse(b?.event_date);
  const end = b?.end_date ? Date.parse(b.end_date) : NaN;
  return collect([
    ['title', str(b?.title).length >= 5 ? null : 'Judul acara minimal 5 karakter.'],
    ['venue_name', str(b?.venue_name).length >= 3 ? null : 'Nama tempat minimal 3 karakter.'],
    ['event_date', Number.isFinite(start) ? null : 'Tanggal mulai tidak valid.'],
    ['end_date', b?.end_date && (!Number.isFinite(end) || end < start) ? 'Tanggal selesai harus sesudah tanggal mulai.' : null],
  ]);
}

export function validateArtist(b: any, partial = false): FieldErrors {
  const has = (k: string) => b?.[k] !== undefined;
  return collect([
    ['name', !partial || has('name') ? (str(b?.name).length >= 2 ? null : 'Nama band minimal 2 karakter.') : null],
    ['genre', !partial || has('genre') ? (str(b?.genre).length >= 2 ? null : 'Genre minimal 2 karakter.') : null],
  ]);
}

/** Pesan error standar dari kumpulan error per kolom. */
export function firstError(e: FieldErrors) {
  return Object.values(e)[0] || 'Data tidak valid.';
}
