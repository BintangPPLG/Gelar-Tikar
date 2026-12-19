import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Check, Copy } from '@phosphor-icons/react';
import { api, ApiError, Order } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { go, href } from '../lib/router';
import { midtransConfig, paySnap } from '../lib/midtrans';
import { cityOf, dateTime, gateFor, longDate, paymentLabel, rupiah } from '../lib/format';
import { BoardText, ErrorNote, Field, Loading, Paper, StatusStamp, Tear, cx } from '../components/ui';
import { StatusHistory, StatusTrack, useCountdown } from '../components/booking';
import { BANKS, checkName, collect, FieldErrors } from '../lib/validation';

export function OrderPage({ code, isNew }: { code: string; isNew: boolean }) {
  const { isLoggedIn, isLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !isLoggedIn) go(`/masuk?next=${encodeURIComponent(`/pesanan/${code}`)}`);
  }, [isLoading, isLoggedIn, code]);

  useEffect(() => {
    if (!isLoggedIn) return;
    let alive = true;
    // sync = ambil pesanan + (bila Midtrans aktif) cek status pembayaran ke Midtrans.
    const load = () =>
      api.orders
        .sync(code)
        .then((r) => alive && setOrder(r.data))
        .catch((e) => alive && setError(e.message));
    load();
    // Selama pesanan masih berjalan (belum selesai/batal), status dicek ulang tiap 10 detik.
    const t = setInterval(() => {
      if (!order || ['pending', 'waiting_verification', 'paid'].includes(order.status)) load();
    }, 10000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [code, isLoggedIn, order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error)
    return (
      <Wrap>
        <Paper className="max-w-xl p-6">
          <ErrorNote>{error}</ErrorNote>
          <a href={href('/tiket-saya')} className="link mt-4 inline-block">
            Ke Tiket saya
          </a>
        </Paper>
      </Wrap>
    );
  if (!order) return <Loading onFelt />;

  const item = order.items?.[0];
  const qty = order.items?.reduce((s, i) => s + i.quantity, 0) || 0;

  return (
    <Wrap>
      <a href={href('/tiket-saya')} className="on-felt inline-flex items-center gap-2 text-chalk-dim no-underline hover:text-chalk">
        <ArrowLeft size={18} /> Semua tiket saya
      </a>
      <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <BoardText as="h1" text={`Pesanan ${order.order_code}`} className="b-lg" />
        <span className="text-chalk-dim">dibuat {dateTime(order.created_at)}</span>
      </div>
      {isNew && order.status === 'pending' && (
        <p className="mt-2 max-w-[60ch] text-chalk" role="status">
          Pesanan sudah dibuat dan kuota disimpan. Selesaikan pembayaran di bawah ini.
        </p>
      )}

      <StatusTrack order={order} />

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {order.status === 'pending' && <PaymentInstructions order={order} onUpdate={setOrder} />}
          {order.status === 'waiting_verification' && <WaitingVerification order={order} />}
          {(order.status === 'paid' || order.status === 'completed') && <ETicket order={order} />}
          {(order.status === 'rejected' || order.status === 'cancelled' || order.status === 'expired') && (
            <Paper pin pinAt="15%" className="px-6 pb-6 pt-8">
              <StatusStamp status={order.status} />
              <h2 className="mt-3 font-board text-[1.375rem] font-medium">
                {order.status === 'rejected' ? 'Pembayaran tidak dapat diverifikasi' : order.status === 'expired' ? 'Batas bayar terlewati' : 'Pesanan dibatalkan'}
              </h2>
              <p className="mt-2 max-w-[58ch] text-ink-soft">
                {lastNote(order) ? `Catatan: ${lastNote(order)} ` : ''}Kuota {qty} tiket sudah dikembalikan. Kamu bisa memesan lagi selama kuota masih ada.
              </p>
              <a href={href('/')} className="btn btn-ink mt-5 no-underline">
                Pesan lagi
              </a>
            </Paper>
          )}
        </div>

        <div className="lg:col-span-5">
          <Paper warm pin pinAt="80%" tilt={0.6} className="px-6 pb-6 pt-7">
            <h2 className="font-board text-[1.125rem] font-medium">Rincian pesanan</h2>
            <dl className="mt-4 space-y-3 text-[0.9375rem]">
              <Line k="Acara" v={order.event_title || '-'} />
              <Line k="Tempat" v={order.venue_name || '-'} />
              <Line k="Kategori" v={`${item?.tier_name || '-'} × ${qty}`} />
              <Line k="Pemegang" v={order.customer_name} />
              <Line k="Pembayaran" v={paymentLabel(order.payment?.payment_method)} />
              <div className="flex justify-between border-t rule pt-3">
                <dt className="text-ink-soft">Total</dt>
                <dd className="font-board text-[1.25rem] font-medium tnum">{rupiah(order.total_amount)}</dd>
              </div>
            </dl>
          </Paper>
          <Paper className="mt-6 px-6 pb-6 pt-6">
            <h2 className="font-board text-[1.125rem] font-medium">Riwayat status</h2>
            <StatusHistory history={order.history} />
          </Paper>
        </div>
      </div>
    </Wrap>
  );
}

function Wrap({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-page px-4 pt-6 sm:px-6">{children}</div>;
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3">
      <dt className="text-ink-soft">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

/** Catatan perubahan status terakhir (mis. alasan penolakan). */
const lastNote = (o: Order) => o.history?.[o.history.length - 1]?.note || '';

function useQr(text: string, size = 220) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: size, margin: 1, color: { dark: '#1b1b18', light: '#f5f2ea' } }).then(setUrl).catch(() => setUrl(''));
  }, [text, size]);
  return url;
}

function PaymentInstructions({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const [gateway, setGateway] = useState<boolean | null>(null);
  useEffect(() => {
    midtransConfig()
      .then((c) => setGateway(c.enabled))
      .catch(() => setGateway(false));
  }, []);
  if (gateway === null) return <Paper className="h-48" />;
  // QRIS / VA lewat Midtrans (otomatis). Transfer bank, atau bila Midtrans mati, memakai konfirmasi + verifikasi panitia.
  const auto = gateway && order.payment?.payment_method !== 'bank_transfer';
  return (
    <>
      {auto ? <MidtransPay order={order} onUpdate={onUpdate} /> : <SimulatedPayment order={order} onUpdate={onUpdate} />}
      <CancelOrder order={order} onUpdate={onUpdate} />
    </>
  );
}

/** Batas bayar + tombol batal (hanya selama menunggu pembayaran). */
function CancelOrder({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const left = useCountdown(order.expires_at);
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cancel = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await api.orders.cancel(order.order_code, reason.trim() || undefined);
      onUpdate(r.data);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="on-felt mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-[0.9375rem] text-chalk-dim">
      {left && (
        <p>
          Batas bayar: <span className="text-chalk">{left}</span> ({dateTime(order.expires_at || '')})
        </p>
      )}
      {!ask ? (
        <button className="underline decoration-chalk/40 hover:text-chalk" onClick={() => setAsk(true)}>
          Batalkan pesanan
        </button>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="alasan">
            Alasan batal (opsional)
          </label>
          <input id="alasan" className="field h-9 w-56 py-1" placeholder="Alasan (opsional)" maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-stamp btn-sm" disabled={busy} onClick={cancel}>
            {busy ? '…' : 'Ya, batalkan'}
          </button>
          <button className="btn btn-chalk btn-sm" disabled={busy} onClick={() => setAsk(false)}>
            Tidak
          </button>
        </span>
      )}
      {err && <p className="w-full text-chalk">{err}</p>}
    </div>
  );
}

/** Setelah pembeli konfirmasi: menunggu panitia. */
function WaitingVerification({ order }: { order: Order }) {
  const p = order.payment;
  return (
    <Paper pin pinAt="15%" className="px-6 pb-7 pt-8 sm:px-8">
      <StatusStamp status="waiting_verification" />
      <h2 className="mt-3 font-board text-[1.375rem] font-medium">Konfirmasi diterima, menunggu panitia</h2>
      <p className="mt-1 max-w-[58ch] text-ink-soft">
        Panitia mencocokkan transfermu dengan mutasi rekening, paling lambat 1×24 jam. Halaman ini memperbarui statusnya sendiri; e-tiket muncul di sini begitu disetujui.
      </p>
      <dl className="mt-5 grid grid-cols-[9rem_1fr] gap-y-2 text-[0.9375rem]">
        <dt className="text-ink-soft">Dikirim dari</dt>
        <dd>{p?.sender_bank} a.n. {p?.sender_name}</dd>
        <dt className="text-ink-soft">Nominal</dt>
        <dd className="tnum">{rupiah(order.total_amount)}</dd>
        <dt className="text-ink-soft">Dikonfirmasi</dt>
        <dd>{dateTime(p?.confirmed_at || '')}</dd>
      </dl>
    </Paper>
  );
}

/** Formulir "Saya sudah bayar": pending → waiting_verification. */
function ConfirmForm({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const [name, setName] = useState(order.customer_name);
  const [bank, setBank] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const n = Number(amount.replace(/\D/g, ''));
    const v = collect({
      sender_name: checkName(name, 'Nama pemilik rekening'),
      sender_bank: bank ? null : 'Pilih bank pengirim.',
      amount: n === Number(order.total_amount) ? null : `Nominal harus tepat ${rupiah(order.total_amount)}.`,
    });
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const r = await api.orders.confirm(order.order_code, { sender_name: name.trim(), sender_bank: bank, amount: n });
      onUpdate(r.data);
    } catch (e: any) {
      if (e instanceof ApiError) setErrors(e.errors);
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-7 border-t rule pt-6">
      <h3 className="font-board text-[1.125rem] font-medium">Sudah transfer? Konfirmasi di sini</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Nama pemilik rekening" id="sender" error={errors.sender_name}>
          <input id="sender" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} aria-invalid={!!errors.sender_name} />
        </Field>
        <Field label="Bank pengirim" id="bank" error={errors.sender_bank}>
          <select id="bank" className="field" value={bank} onChange={(e) => setBank(e.target.value)} aria-invalid={!!errors.sender_bank}>
            <option value="">Pilih bank…</option>
            {BANKS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field label="Nominal yang ditransfer" id="nominal" hint={`Harus tepat ${rupiah(order.total_amount)}.`} error={errors.amount} className="sm:col-span-2">
          <input id="nominal" className="field tnum" inputMode="numeric" placeholder={String(order.total_amount)} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} aria-invalid={!!errors.amount} />
        </Field>
      </div>
      {err && (
        <div className="mt-4">
          <ErrorNote>{err}</ErrorNote>
        </div>
      )}
      <button className="btn btn-ink mt-5" type="submit" disabled={busy}>
        {busy ? 'Mengirim…' : 'Kirim konfirmasi pembayaran'}
      </button>
    </form>
  );
}

/** Pembayaran sungguhan lewat Midtrans Snap (sandbox/production sesuai .env backend). */
function MidtransPay({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const pay = async () => {
    setBusy(true);
    setMsg('');
    try {
      const result = await paySnap(order.order_code);
      const fresh = await api.orders.sync(order.order_code);
      onUpdate(fresh.data);
      if (fresh.data.status === 'pending') {
        setMsg(
          result === 'pending'
            ? 'Menunggu pembayaranmu. Selesaikan sesuai instruksi Midtrans; halaman ini memperbarui statusnya sendiri.'
            : result === 'error'
            ? 'Pembayaran gagal. Coba lagi atau pilih cara bayar lain.'
            : 'Pembayaran belum selesai. Tekan tombol bayar lagi untuk melanjutkan.'
        );
      }
    } catch (e: any) {
      setMsg(e.message || 'Gagal membuka pembayaran.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper pin pinAt="15%" className="px-6 pb-7 pt-8 sm:px-8">
      <StatusStamp status="pending" />
      <h2 className="mt-3 font-board text-[1.375rem] font-medium">Bayar {rupiah(order.total_amount)}</h2>
      <p className="mt-1 max-w-[58ch] text-ink-soft">
        Pembayaran diproses Midtrans dengan {paymentLabel(order.payment?.payment_method)}. E-tiket aktif otomatis begitu pembayaran diterima, tanpa menunggu panitia.
      </p>
      <button className="btn btn-ink mt-6" onClick={pay} disabled={busy}>
        {busy ? 'Membuka pembayaran…' : 'Bayar sekarang'}
      </button>
      {msg && (
        <p className="mt-4 max-w-[58ch] text-[0.9375rem]" role="status">
          {msg}
        </p>
      )}
      <p className="mt-7 border-t rule pt-5 text-[0.875rem] text-ink-soft">Batas bayar 24 jam. Lewat dari itu pesanan batal dan kuota dikembalikan.</p>
    </Paper>
  );
}

function SimulatedPayment({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const p = order.payment;
  const qrisUrl = useQr(`QRIS-SIMULASI|GELARTIKAR|${order.order_code}|${order.total_amount}`, 200);
  const [copied, setCopied] = useState(false);
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text.replace(/\s/g, '')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <Paper pin pinAt="15%" className="px-6 pb-7 pt-8 sm:px-8">
      <StatusStamp status="pending" />
      <h2 className="mt-3 font-board text-[1.375rem] font-medium">Bayar {rupiah(order.total_amount)}</h2>
      <p className="mt-1 text-ink-soft">Bayar tepat sesuai nominal supaya panitia mudah mencocokkan pembayaranmu.</p>

      {p?.payment_method === 'bank_transfer' ? (
        <div className="mt-6">
          <p className="text-[0.875rem] text-ink-soft">Transfer ke rekening panitia (fiktif)</p>
          <p className="mt-1 font-board text-[1.5rem] tracking-[0.04em] tnum">BCA 123 456 7890</p>
          <p className="text-[0.9375rem]">a.n. Panitia Gelar Tikar</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="text-[0.9375rem]">
              Tulis berita transfer: <span className="font-board tracking-[0.06em]">{p.payment_reference}</span>
            </p>
            <button className="btn btn-line btn-sm" type="button" onClick={() => copy(p.payment_reference || '')}>
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        </div>
      ) : p?.payment_method === 'virtual_account' ? (
        <div className="mt-6">
          <p className="text-[0.875rem] text-ink-soft">Nomor Virtual Account (simulasi)</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <p className="font-board text-[1.75rem] tracking-[0.06em] tnum">{p.payment_reference}</p>
            <button className="btn btn-line btn-sm" onClick={() => copy(p.payment_reference || '')}>
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
          <ol className="mt-5 list-decimal space-y-1.5 pl-5 text-[0.9375rem] text-ink-soft">
            <li>Buka aplikasi bank, pilih Transfer lalu Virtual Account.</li>
            <li>Masukkan nomor di atas dan periksa nama penerima: Gelar Tikar.</li>
            <li>Bayar {rupiah(order.total_amount)}, lalu simpan bukti transfer.</li>
          </ol>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
          {qrisUrl ? (
            <img src={qrisUrl} width={200} height={200} alt={`Kode QRIS simulasi untuk pesanan ${order.order_code}`} className="border border-paper-edge" />
          ) : (
            <div className="h-[200px] w-[200px] bg-paper-warm" />
          )}
          <div>
            <p className="text-[0.875rem] text-ink-soft">QRIS (simulasi)</p>
            <p className="font-medium">Gelar Tikar · {order.order_code}</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[0.9375rem] text-ink-soft">
              <li>Buka aplikasi bank atau dompet digital.</li>
              <li>Pindai kode QR ini.</li>
              <li>Pastikan nominal {rupiah(order.total_amount)}, lalu bayar.</li>
            </ol>
          </div>
        </div>
      )}

      <ConfirmForm order={order} onUpdate={onUpdate} />
    </Paper>
  );
}

function ETicket({ order }: { order: Order }) {
  const item = order.items?.[0];
  const qty = order.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const qr = useQr(item?.ticket_code || order.order_code, 240);
  return (
    <Paper pin pinAt="50%">
      <div className="flex items-start justify-between gap-4 overflow-hidden bg-felt px-6 pb-5 pt-7 text-chalk">
        <div>
          <BoardText text={`Gelar Tikar ${cityOf(order.event_title || '')}`} className="b-lg block" />
        </div>
        <span className="stamp mt-2 border-chalk text-chalk">{order.status === 'completed' ? 'Sudah dipakai' : 'E-tiket'}</span>
      </div>
      <div className="grid gap-6 px-6 py-6 sm:grid-cols-[1fr_auto]">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[0.9375rem]">
          <div className="col-span-2">
            <dt className="text-[0.8125rem] text-ink-soft">Pemegang</dt>
            <dd className="font-medium">{order.customer_name}</dd>
          </div>
          <div>
            <dt className="text-[0.8125rem] text-ink-soft">Kategori</dt>
            <dd>{item?.tier_name}</dd>
          </div>
          <div>
            <dt className="text-[0.8125rem] text-ink-soft">Jumlah tiket</dt>
            <dd className="tnum">{qty}</dd>
          </div>
          <div>
            <dt className="text-[0.8125rem] text-ink-soft">Berlaku</dt>
            <dd>{item?.valid_for || longDate(order.event_date)}</dd>
          </div>
          <div>
            <dt className="text-[0.8125rem] text-ink-soft">Masuk lewat</dt>
            <dd>{gateFor(item?.tier_name)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[0.8125rem] text-ink-soft">Tempat</dt>
            <dd>{order.venue_name}</dd>
          </div>
        </dl>
        <div className="justify-self-center text-center">
          {qr && <img src={qr} width={160} height={160} alt={`Kode QR tiket ${item?.ticket_code}`} className={cx(order.status === 'completed' && 'opacity-30')} />}
          <p className="mt-1 font-board text-[0.875rem] tracking-[0.06em] tnum">{item?.ticket_code}</p>
        </div>
      </div>
      <Tear />
      {order.status === 'completed' ? (
        <p className="px-6 pb-6 pt-4 text-[0.875rem] text-ink-soft">
          Tiket ini sudah dipakai masuk pada {dateTime(order.checked_in_at || '')}. Kode QR tidak berlaku lagi. Terima kasih sudah datang!
        </p>
      ) : (
      <p className="px-6 pb-6 pt-4 text-[0.875rem] text-ink-soft">
        Tunjukkan kode QR ini di {gateFor(item?.tier_name)} dan tukar dengan {qty > 1 ? `${qty} gelang kain` : 'gelang kain'}. Bawa kartu identitas atas nama pemegang.
      </p>
      )}
    </Paper>
  );
}
