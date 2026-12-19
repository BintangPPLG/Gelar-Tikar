import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import QRCode from 'react-native-qrcode-svg';
import { api, ApiError, Order } from '../../lib/api';
import { cityOf, countdown, dateTime, gateFor, paymentLabel, rupiah } from '../../lib/format';
import { BANKS, checkName, collect, FieldErrors } from '../../lib/validation';
import { Button, C, ErrorNote, Field, History, Loading, Muted, Paper, Row, Stamp, StatusTrack, STATUS_TEXT, st } from '../../components/ui';

/**
 * Detail booking. Isi layar mengikuti status:
 *  pending → instruksi bayar + konfirmasi transfer + batal
 *  waiting_verification → menunggu panitia
 *  paid / completed → e-tiket dengan kode QR
 *  cancelled / rejected / expired → keterangan
 */
export default function OrderDetail() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [gateway, setGateway] = useState<{ enabled: boolean; is_production: boolean } | null>(null);

  const load = useCallback(async () => {
    try {
      setOrder((await api.order(String(code))).data);
      setError('');
    } catch (e: any) {
      setError(e.message);
    }
  }, [code]);

  useEffect(() => {
    load();
    api
      .paymentConfig()
      .then((r) => setGateway(r.data))
      .catch(() => setGateway({ enabled: false, is_production: false }));
  }, [load]);

  // Selama pesanan masih berjalan, status diperbarui tiap 10 detik (mis. setelah panitia memverifikasi).
  useEffect(() => {
    if (!order || !['pending', 'waiting_verification', 'paid'].includes(order.status)) return;
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [order?.status, load]);

  if (error && !order)
    return (
      <View style={[st.screen, st.pad]}>
        <ErrorNote>{error}</ErrorNote>
      </View>
    );
  if (!order || !gateway) return <View style={st.screen}><Loading light /></View>;

  const item = order.items?.[0];
  const qty = order.items?.reduce((s, i) => s + i.quantity, 0) || 0;
  const auto = gateway.enabled && order.payment?.payment_method !== 'bank_transfer';
  const lastNote = order.history?.[order.history.length - 1]?.note;

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad} refreshControl={<RefreshControl refreshing={false} tintColor={C.chalk} onRefresh={load} />}>
      <Stack.Screen options={{ title: order.order_code }} />
      <Text style={{ color: C.chalk, fontSize: 22, fontWeight: '800', letterSpacing: 1 }}>{order.order_code}</Text>
      <Muted light>dibuat {dateTime(order.created_at)}</Muted>
      <StatusTrack status={order.status} />

      {order.status === 'pending' && (
        <>
          {auto ? <MidtransPay order={order} production={gateway.is_production} onDone={load} /> : <ManualPay order={order} onUpdate={setOrder} />}
          <CancelBox order={order} onUpdate={setOrder} />
        </>
      )}

      {order.status === 'waiting_verification' && (
        <Paper>
          <Stamp status="waiting_verification" />
          <Text style={[st.h2, { marginTop: 10 }]}>Konfirmasi diterima, menunggu panitia</Text>
          <Muted>Panitia mencocokkan transfermu paling lambat 1×24 jam. Layar ini memperbarui statusnya sendiri.</Muted>
          <View style={{ marginTop: 10 }}>
            <Row k="Dikirim dari" v={`${order.payment?.sender_bank} a.n. ${order.payment?.sender_name}`} />
            <Row k="Dikonfirmasi" v={dateTime(order.payment?.confirmed_at)} />
          </View>
        </Paper>
      )}

      {(order.status === 'paid' || order.status === 'completed') && (
        <Paper style={{ padding: 0 }}>
          <View style={{ backgroundColor: C.felt, padding: 18, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: C.chalk, fontSize: 20, fontWeight: '800', letterSpacing: 1, flex: 1, marginRight: 10 }}>GELAR TIKAR {cityOf(order.event_title || '').toUpperCase()}</Text>
            <Text style={{ color: C.chalk, borderWidth: 1, borderColor: C.chalk, paddingHorizontal: 6, alignSelf: 'flex-start', fontSize: 11, fontWeight: '700' }}>
              {order.status === 'completed' ? 'SUDAH DIPAKAI' : 'E-TIKET'}
            </Text>
          </View>
          <View style={{ padding: 18, alignItems: 'center' }}>
            <View style={{ opacity: order.status === 'completed' ? 0.25 : 1, padding: 8, backgroundColor: C.paper }}>
              <QRCode value={item?.ticket_code || order.order_code} size={190} color={C.ink} backgroundColor={C.paper} />
            </View>
            <Text style={{ marginTop: 8, fontWeight: '700', letterSpacing: 1, color: C.ink }}>{item?.ticket_code}</Text>
          </View>
          <View style={{ paddingHorizontal: 18, paddingBottom: 18 }}>
            <Row k="Pemegang" v={order.customer_name} />
            <Row k="Kategori" v={`${item?.tier_name} × ${qty}`} />
            <Row k="Berlaku" v={item?.valid_for || '-'} />
            <Row k="Masuk lewat" v={gateFor(item?.tier_name)} />
            <Row k="Tempat" v={order.venue_name} />
            <Muted style={{ marginTop: 10 }}>
              {order.status === 'completed'
                ? `Sudah check-in pada ${dateTime(order.checked_in_at)}. Kode QR tidak berlaku lagi.`
                : `Tunjukkan kode QR ini ke petugas ${gateFor(item?.tier_name)} dan tukar dengan ${qty} gelang. Bawa kartu identitas.`}
            </Muted>
          </View>
        </Paper>
      )}

      {['cancelled', 'rejected', 'expired'].includes(order.status) && (
        <Paper>
          <Stamp status={order.status} />
          <Text style={[st.h2, { marginTop: 10 }]}>{STATUS_TEXT[order.status]}</Text>
          {lastNote ? <Muted>Catatan: {lastNote}</Muted> : null}
          <Muted style={{ marginTop: 6 }}>Kuota {qty} tiket sudah dikembalikan. Kamu bisa memesan lagi selama kuota masih ada.</Muted>
        </Paper>
      )}

      <Paper warm>
        <Text style={st.h2}>Rincian pesanan</Text>
        <Row k="Acara" v={order.event_title} />
        <Row k="Tempat" v={order.venue_name} />
        <Row k="Kategori" v={`${item?.tier_name} × ${qty}`} />
        <Row k="Pemegang" v={order.customer_name} />
        <Row k="Pembayaran" v={paymentLabel(order.payment?.payment_method)} />
        <Row k="Total" v={rupiah(order.total_amount)} />
      </Paper>

      <Paper>
        <Text style={st.h2}>Riwayat status</Text>
        <History history={order.history} />
      </Paper>
    </ScrollView>
  );
}

/** Instruksi transfer manual + formulir konfirmasi (pending → waiting_verification). */
function ManualPay({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const [name, setName] = useState(order.customer_name);
  const [bank, setBank] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const m = order.payment?.payment_method;

  const submit = async () => {
    setError('');
    const n = Number(amount.replace(/\D/g, ''));
    const e = collect({
      sender_name: checkName(name, 'Nama pemilik rekening'),
      sender_bank: bank ? null : 'Pilih bank pengirim.',
      amount: n === Number(order.total_amount) ? null : `Nominal harus tepat ${rupiah(order.total_amount)}.`,
    });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      onUpdate((await api.confirm(order.order_code, { sender_name: name.trim(), sender_bank: bank, amount: n })).data);
    } catch (er: any) {
      if (er instanceof ApiError) setErrors(er.errors);
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper>
      <Stamp status="pending" />
      <Text style={[st.h2, { marginTop: 10 }]}>Bayar {rupiah(order.total_amount)}</Text>
      {m === 'bank_transfer' ? (
        <>
          <Muted>Transfer ke rekening panitia (fiktif):</Muted>
          <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 1, color: C.ink, marginTop: 4 }}>BCA 123 456 7890</Text>
          <Muted>a.n. Panitia Gelar Tikar · berita transfer: {order.payment?.payment_reference}</Muted>
        </>
      ) : (
        <>
          <Muted>{paymentLabel(m)} (simulasi): bayar ke {order.payment?.payment_reference}</Muted>
        </>
      )}
      <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 14, paddingTop: 14 }}>
        <Text style={[st.h2, { fontSize: 16 }]}>Sudah transfer? Konfirmasi</Text>
        <Field label="Nama pemilik rekening" value={name} onChangeText={setName} maxLength={100} error={errors.sender_name} />
        <Text style={st.label}>Bank pengirim</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {BANKS.map((b) => (
            <Pressable key={b} onPress={() => setBank(b)} style={[st.chip, bank === b && { backgroundColor: C.ink, borderColor: C.ink }]}>
              <Text style={{ color: bank === b ? C.paper : C.ink }}>{b}</Text>
            </Pressable>
          ))}
        </View>
        {errors.sender_bank ? <Text style={[st.error, { marginTop: 0, marginBottom: 10 }]}>{errors.sender_bank}</Text> : null}
        <Field label="Nominal yang ditransfer" value={amount} onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))} keyboardType="number-pad" placeholder={String(order.total_amount)} hint={`Harus tepat ${rupiah(order.total_amount)}.`} error={errors.amount} />
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button label="Kirim konfirmasi pembayaran" kind="ink" onPress={submit} busy={busy} />
      </View>
    </Paper>
  );
}

/** Pembayaran otomatis lewat Midtrans Snap (dibuka di browser HP). */
function MidtransPay({ order, production, onDone }: { order: Order; production: boolean; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const pay = async () => {
    setBusy(true);
    setMsg('');
    try {
      const { token } = (await api.pay(order.order_code)).data;
      const host = production ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
      await WebBrowser.openBrowserAsync(`${host}/snap/v2/vtweb/${token}`);
      onDone();
      setMsg('Kalau sudah membayar, status berubah sendiri dalam beberapa detik.');
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Paper>
      <Stamp status="pending" />
      <Text style={[st.h2, { marginTop: 10 }]}>Bayar {rupiah(order.total_amount)}</Text>
      <Muted>Dibayar lewat Midtrans ({paymentLabel(order.payment?.payment_method)}). E-tiket aktif otomatis setelah pembayaran diterima.</Muted>
      <Button label="Bayar sekarang" kind="ink" onPress={pay} busy={busy} style={{ marginTop: 14 }} />
      {msg ? <Muted style={{ marginTop: 10 }}>{msg}</Muted> : null}
    </Paper>
  );
}

/** Batas bayar + batalkan pesanan (pending → cancelled). */
function CancelBox({ order, onUpdate }: { order: Order; onUpdate: (o: Order) => void }) {
  const [ask, setAsk] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cancel = async () => {
    setBusy(true);
    setErr('');
    try {
      onUpdate((await api.cancel(order.order_code, reason.trim() || undefined)).data);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ marginBottom: 16 }}>
      <Muted light>
        Batas bayar: <Text style={{ color: C.chalk, fontWeight: '700' }}>{countdown(order.expires_at)}</Text> ({dateTime(order.expires_at)})
      </Muted>
      {!ask ? (
        <Pressable onPress={() => setAsk(true)} style={{ marginTop: 8 }}>
          <Text style={{ color: C.chalk, textDecorationLine: 'underline' }}>Batalkan pesanan</Text>
        </Pressable>
      ) : (
        <Paper warm style={{ marginTop: 10 }}>
          <Field label="Alasan batal (opsional)" value={reason} onChangeText={setReason} maxLength={200} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Ya, batalkan" onPress={cancel} busy={busy} style={{ flex: 1 }} />
            <Button label="Tidak" kind="line" onPress={() => setAsk(false)} style={{ flex: 1 }} />
          </View>
          {err ? <ErrorNote>{err}</ErrorNote> : null}
        </Paper>
      )}
    </View>
  );
}
