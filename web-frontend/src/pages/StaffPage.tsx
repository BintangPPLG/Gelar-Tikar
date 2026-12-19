import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle, MagnifyingGlass, XCircle } from '@phosphor-icons/react';
import { api, Order } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { go, href } from '../lib/router';
import { cityOf, dateTime, gateFor } from '../lib/format';
import { STATUS_TEXT } from '../components/booking';
import { BoardText, ErrorNote, Field, Loading, Paper, StatusStamp, cx } from '../components/ui';

const CODE_RE = /^GT-[A-Z0-9-]{6,20}$/;

/**
 * Halaman petugas gerbang (peran staff; panitia juga boleh).
 * Alur: ketik / pindai kode tiket → cek data → izinkan masuk (check-in) → status pesanan menjadi "Selesai".
 */
export function StaffPage() {
  const { isLoggedIn, isLoading, isStaff, isAdmin } = useAuth();
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const [found, setFound] = useState<Order | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<Order[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isLoading && !isLoggedIn) go(`/masuk?next=${encodeURIComponent('/petugas')}`);
  }, [isLoading, isLoggedIn]);

  const loadRecent = useCallback(() => {
    api.staff
      .recent()
      .then((r) => setRecent(r.data))
      .catch(() => setRecent([]));
  }, []);
  useEffect(() => {
    if (isStaff || isAdmin) loadRecent();
  }, [isStaff, isAdmin, loadRecent]);

  if (isLoading) return <Loading onFelt />;
  if (!isStaff && !isAdmin)
    return (
      <div className="mx-auto max-w-page px-4 pt-8 sm:px-6">
        <Paper className="max-w-xl p-6">
          <p className="font-medium">Halaman ini khusus petugas gerbang.</p>
          <p className="mt-1 text-ink-soft">Masuk dengan akun petugas (petugas@gelartikar.id) untuk check-in tiket.</p>
          <a href={href('/')} className="link mt-4 inline-block">
            Kembali ke acara
          </a>
        </Paper>
      </div>
    );

  const clean = (v: string) => v.trim().toUpperCase().replace(/\s+/g, '');

  const lookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setResult(null);
    setFound(null);
    const c = clean(code);
    if (!CODE_RE.test(c)) return setCodeErr('Format kode: GT-JKT-7K2M9Q-1 (kode tiket) atau GT-7K2M9Q (kode pesanan).');
    setCodeErr('');
    setBusy(true);
    try {
      const r = await api.staff.lookup(c);
      setFound(r.data);
    } catch (er: any) {
      setResult({ ok: false, text: er.message });
    } finally {
      setBusy(false);
    }
  };

  const checkIn = async () => {
    if (!found) return;
    setBusy(true);
    try {
      const r = await api.staff.checkIn(found.items?.[0]?.ticket_code || found.order_code);
      setFound(r.data);
      setResult({ ok: true, text: r.message });
      setCode('');
      loadRecent();
      input.current?.focus();
    } catch (er: any) {
      setResult({ ok: false, text: er.message });
    } finally {
      setBusy(false);
    }
  };

  const qty = found?.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const item = found?.items?.[0];

  return (
    <div className="mx-auto max-w-page px-4 pt-4 sm:px-6">
      <BoardText as="h1" text="Gerbang masuk" className="b-lg block" />
      <p className="on-felt mt-1 max-w-[60ch] text-chalk-dim">
        Ketik kode di bawah kode QR e-tiket, atau pakai pemindai barcode (otomatis mengetik lalu Enter). Hanya pesanan berstatus lunas yang boleh masuk, dan setiap tiket hanya bisa dipakai sekali.
      </p>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Paper pin pinAt="12%" className="px-6 pb-6 pt-8">
            <form onSubmit={lookup} noValidate className="flex flex-wrap items-end gap-3">
              <Field label="Kode tiket atau kode pesanan" id="kode" error={codeErr} className="min-w-[16rem] flex-1">
                <input
                  id="kode"
                  ref={input}
                  autoFocus
                  className="field font-board uppercase tracking-[0.06em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="GT-JKT-7K2M9Q-1"
                  maxLength={24}
                  autoComplete="off"
                  aria-invalid={!!codeErr}
                />
              </Field>
              <button className="btn btn-ink" type="submit" disabled={busy}>
                <MagnifyingGlass size={18} /> Periksa
              </button>
            </form>

            {result && (
              <div className={cx('mt-5 flex items-start gap-3 p-4', result.ok ? 'bg-paper-warm' : 'border border-stamp')} role="status">
                {result.ok ? <CheckCircle size={26} weight="fill" className="shrink-0 text-ink" /> : <XCircle size={26} weight="fill" className="shrink-0 text-stamp" />}
                <p className={cx('text-[1rem]', !result.ok && 'text-stamp')}>{result.text}</p>
              </div>
            )}

            {found && (
              <div className="mt-6 border-t rule pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-board text-[1.375rem] font-medium">{found.customer_name}</p>
                  <StatusStamp status={found.status} />
                </div>
                <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1.5 text-[0.9375rem]">
                  <dt className="text-ink-soft">Acara</dt>
                  <dd>{cityOf(found.event_title || '')}</dd>
                  <dt className="text-ink-soft">Kategori</dt>
                  <dd>
                    {item?.tier_name} × {qty} {item?.valid_for && <span className="text-ink-soft">· berlaku {item.valid_for}</span>}
                  </dd>
                  <dt className="text-ink-soft">Gerbang</dt>
                  <dd>{gateFor(item?.tier_name)}</dd>
                  <dt className="text-ink-soft">Kode tiket</dt>
                  <dd className="font-board tracking-[0.04em]">{item?.ticket_code}</dd>
                  <dt className="text-ink-soft">No. identitas</dt>
                  <dd className="tnum">{found.customer_id_card || '-'}</dd>
                  <dt className="text-ink-soft">Status</dt>
                  <dd>{STATUS_TEXT[found.status]}</dd>
                  {found.checked_in_at && (
                    <>
                      <dt className="text-ink-soft">Check-in</dt>
                      <dd>{dateTime(found.checked_in_at)}</dd>
                    </>
                  )}
                </dl>
                {found.status === 'paid' ? (
                  <div className="mt-5">
                    <p className="text-[0.9375rem] text-ink-soft">Cocokkan nama dengan kartu identitas, lalu izinkan masuk.</p>
                    <button className="btn btn-stamp mt-3" disabled={busy} onClick={checkIn}>
                      {busy ? 'Memproses…' : `Izinkan masuk · beri ${qty} gelang`}
                    </button>
                  </div>
                ) : found.status !== 'completed' ? (
                  <div className="mt-5">
                    <ErrorNote>Tiket belum berlaku atau sudah batal. Arahkan pembeli ke meja panitia.</ErrorNote>
                  </div>
                ) : null}
              </div>
            )}
          </Paper>
        </div>

        <div className="lg:col-span-5">
          <Paper warm pin pinAt="80%" className="px-6 pb-4 pt-7">
            <h2 className="font-board text-[1.125rem] font-medium">Check-in terakhir</h2>
            {!recent ? (
              <p className="mt-3 text-ink-soft">Memuat…</p>
            ) : recent.length === 0 ? (
              <p className="mt-3 text-ink-soft">Belum ada yang check-in.</p>
            ) : (
              <ul className="mt-2">
                {recent.map((o) => (
                  <li key={o.id} className="flex justify-between gap-3 border-b rule py-2.5 text-[0.9375rem] last:border-b-0">
                    <span>
                      <span className="font-medium">{o.customer_name}</span>
                      <span className="block text-[0.8125rem] text-ink-soft">
                        {o.items?.[0]?.tier_name} × {o.items?.reduce((s, i) => s + i.quantity, 0)} · {cityOf(o.event_title || '')}
                      </span>
                    </span>
                    <span className="shrink-0 text-[0.8125rem] text-ink-soft">{dateTime(o.checked_in_at || '')}</span>
                  </li>
                ))}
              </ul>
            )}
          </Paper>
        </div>
      </div>
    </div>
  );
}
