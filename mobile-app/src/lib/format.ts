const TZ = 'Asia/Jakarta';

export const rupiah = (n: number) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');

export const dateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TZ }) : '-';

export const longDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }) : '';

export function dateRange(start?: string, end?: string) {
  if (!start) return '';
  const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ };
  const s = new Date(start).toLocaleDateString('id-ID', o);
  if (!end) return s;
  const e = new Date(end).toLocaleDateString('id-ID', o);
  return s === e ? s : `${new Date(start).toLocaleDateString('id-ID', { day: 'numeric', timeZone: TZ })} – ${e}`;
}

export const cityOf = (title: string) => title.replace(/^Gelar Tikar\s+\d{4}\s*/i, '').trim() || title;

export const paymentLabel = (m?: string) =>
  m === 'virtual_account' ? 'Virtual Account' : m === 'qris' ? 'QRIS' : m === 'bank_transfer' ? 'Transfer bank' : m || '-';

export const gateFor = (tierName?: string) => (tierName && /terusan/i.test(tierName) ? 'Gerbang 2' : 'Gerbang 1');

export function countdown(iso?: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'waktu habis';
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return h > 0 ? `${h} jam ${m} menit lagi` : `${m} menit lagi`;
}

/** Sama dengan aturan di backend. */
export const MAX_PER_ORDER = 4;
export const SERVICE_FEE = 10000;
