import React, { useEffect, useState } from 'react';
import type { Order, OrderStatus, StatusLog } from '../api/client';
import { dateTime } from '../lib/format';
import { cx } from './ui';

/** Label status untuk pembeli (dipakai juga di stempel status). */
export const STATUS_TEXT: Record<OrderStatus, string> = {
  pending: 'Menunggu pembayaran',
  waiting_verification: 'Menunggu verifikasi',
  paid: 'Lunas · e-tiket aktif',
  completed: 'Selesai · sudah masuk',
  cancelled: 'Dibatalkan',
  rejected: 'Ditolak',
  expired: 'Kedaluwarsa',
};

const ROLE_TEXT: Record<string, string> = { customer: 'Pembeli', staff: 'Petugas gerbang', admin: 'Panitia', system: 'Sistem' };

/**
 * Jalur status booking:
 * Dipesan → Dibayar → Diverifikasi (e-tiket aktif) → Check-in (selesai).
 * Bila batal/ditolak/kedaluwarsa, jalur berhenti di langkah itu dengan tanda merah.
 */
export function StatusTrack({ order }: { order: Order }) {
  const s = order.status;
  // Berapa langkah yang sudah selesai untuk tiap status.
  const doneCount: Record<OrderStatus, number> = { pending: 1, waiting_verification: 2, paid: 3, completed: 4, cancelled: 1, expired: 1, rejected: 2 };
  const stopped = s === 'cancelled' || s === 'rejected' || s === 'expired';
  const n = doneCount[s];

  const steps = [
    { label: 'Pesanan dibuat', sub: 'kuota disimpan' },
    { label: 'Pembayaran', sub: 'bayar & konfirmasi' },
    { label: 'Diverifikasi', sub: 'e-tiket aktif' },
    { label: 'Check-in', sub: 'selesai, masuk venue' },
  ];

  return (
    <ol className="on-felt mt-6 grid max-w-4xl grid-cols-2 gap-y-4 border-t border-felt-line sm:grid-cols-4" aria-label="Status pesanan">
      {steps.map((st, i) => {
        const done = i < n;
        const current = !stopped && i === n;
        const bad = stopped && i === n;
        return (
          <li key={st.label} className="relative pr-3 pt-4">
            <span
              className={cx(
                'absolute -top-[5px] left-0 h-[9px] w-[9px] rounded-full',
                bad ? 'bg-stamp' : done ? 'bg-chalk' : current ? 'bg-chalk-dim ring-4 ring-chalk/15' : 'bg-felt-line'
              )}
              aria-hidden="true"
            />
            <span className={cx('block text-[0.875rem] leading-5', done || current || bad ? 'text-chalk' : 'text-chalk-dim')}>
              {bad ? STATUS_TEXT[s] : st.label}
            </span>
            <span className="block text-[0.8125rem] text-chalk-dim">{bad ? 'alur berhenti di sini' : current ? 'sedang berlangsung' : st.sub}</span>
            <span className="sr-only">{done ? '(selesai)' : current ? '(sekarang)' : '(belum)'}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Riwayat perubahan status (siapa, kapan, catatan). */
export function StatusHistory({ history }: { history?: StatusLog[] }) {
  if (!history?.length) return null;
  return (
    <ol className="mt-4 space-y-4 border-l border-[#c9c1ab] pl-5">
      {history.map((h, i) => (
        <li key={`${h.id}-${i}`} className="relative">
          <span className="absolute -left-[25px] top-1.5 h-[9px] w-[9px] rounded-full bg-ink" aria-hidden="true" />
          <p className="font-medium">{STATUS_TEXT[h.to_status]}</p>
          <p className="text-[0.8125rem] text-ink-soft">
            {dateTime(h.created_at)} · {ROLE_TEXT[h.actor_role || 'system']}
            {h.actor_name && h.actor_role !== 'system' ? ` (${h.actor_name})` : ''}
          </p>
          {h.note && <p className="mt-0.5 text-[0.875rem]">{h.note}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Hitung mundur batas bayar, mis. "23 jam 12 menit lagi". */
export function useCountdown(iso?: string | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!iso) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [iso]);
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'waktu habis';
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return h > 0 ? `${h} jam ${m} menit lagi` : `${m} menit lagi`;
}
