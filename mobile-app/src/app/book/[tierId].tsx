import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api, ApiError, Event, TicketTier } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { cityOf, dateRange, MAX_PER_ORDER, rupiah, SERVICE_FEE } from '../../lib/format';
import { checkIdCard, checkName, checkPhone, collect, FieldErrors, normPhone } from '../../lib/validation';
import { Button, C, ErrorNote, Field, Loading, Muted, Paper, st } from '../../components/ui';

type Method = 'bank_transfer' | 'qris' | 'virtual_account';
const METHODS: [Method, string, string][] = [
  ['bank_transfer', 'Transfer bank', 'Transfer manual lalu konfirmasi; panitia memverifikasi.'],
  ['qris', 'QRIS', 'Bayar dengan aplikasi bank / dompet digital.'],
  ['virtual_account', 'Virtual Account', 'Nomor rekening khusus pesanan ini.'],
];

/** Formulir booking: data pemegang tiket, jumlah, cara bayar. */
export default function Book() {
  const { tierId, event: slug } = useLocalSearchParams<{ tierId: string; event: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<{ ev: Event; tier: TicketTier } | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [qty, setQty] = useState(1);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [idCard, setIdCard] = useState('');
  const [method, setMethod] = useState<Method>('bank_transfer');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Data akun bisa baru tersedia setelah sesi selesai dimuat: isi kolom yang masih kosong.
  useEffect(() => {
    if (!user) return;
    setName((n) => n || user.name);
    setPhone((p) => p || user.phone || '');
  }, [user]);

  useEffect(() => {
    api
      .event(String(slug))
      .then((r) => {
        const tier = r.data.ticket_tiers?.find((t) => t.id === Number(tierId));
        if (tier) setData({ ev: r.data, tier });
        else setLoadErr('Kategori tiket tidak ditemukan.');
      })
      .catch((e) => setLoadErr(e.message));
  }, [slug, tierId]);

  if (loadErr)
    return (
      <View style={[st.screen, st.pad]}>
        <ErrorNote>{loadErr}</ErrorNote>
      </View>
    );
  if (!data) return <View style={st.screen}><Loading light /></View>;

  const { ev, tier } = data;
  const left = Math.max(0, tier.total_quota - tier.sold_count);
  const maxQty = Math.min(MAX_PER_ORDER, left);
  const total = tier.price * qty + SERVICE_FEE;

  const submit = async () => {
    setError('');
    const e = collect({
      customer_name: checkName(name, 'Nama pemegang tiket'),
      customer_phone: checkPhone(phone),
      customer_id_card: checkIdCard(idCard),
      quantity: qty >= 1 && qty <= maxQty ? null : `Jumlah tiket 1 sampai ${maxQty}.`,
      agree: agree ? null : 'Setujui ketentuan dulu sebelum memesan.',
    });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await api.createOrder({
        event_id: ev.id,
        tier_id: tier.id,
        quantity: qty,
        customer_name: name.trim(),
        customer_phone: normPhone(phone),
        customer_id_card: idCard || undefined,
        payment_method: method,
      });
      router.replace(`/order/${r.data.order_code}`);
    } catch (er: any) {
      if (er instanceof ApiError) setErrors(er.errors);
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
      <Paper warm>
        <Muted>
          {cityOf(ev.title)} · {dateRange(ev.event_date, ev.end_date)}
        </Muted>
        <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink }}>{tier.name}</Text>
        <Muted>{ev.venue_name}</Muted>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
          <Text style={{ color: C.ink }}>Jumlah tiket</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#c9c1ab' }}>
            <Pressable accessibilityLabel="Kurangi" onPress={() => setQty((q) => Math.max(1, q - 1))} style={{ paddingHorizontal: 16, paddingVertical: 8, opacity: qty <= 1 ? 0.3 : 1 }}>
              <Text style={{ fontSize: 18 }}>−</Text>
            </Pressable>
            <Text style={{ width: 28, textAlign: 'center', fontSize: 16, fontWeight: '700' }}>{qty}</Text>
            <Pressable accessibilityLabel="Tambah" onPress={() => setQty((q) => Math.min(maxQty, q + 1))} style={{ paddingHorizontal: 16, paddingVertical: 8, opacity: qty >= maxQty ? 0.3 : 1 }}>
              <Text style={{ fontSize: 18 }}>+</Text>
            </Pressable>
          </View>
        </View>
        {errors.quantity ? <Text style={st.error}>{errors.quantity}</Text> : null}
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 14, paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted>
              {qty} × {rupiah(tier.price)}
            </Muted>
            <Muted>{rupiah(tier.price * qty)}</Muted>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Muted>Biaya layanan</Muted>
            <Muted>{rupiah(SERVICE_FEE)}</Muted>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <Text style={{ fontWeight: '700', color: C.ink }}>Total bayar</Text>
            <Text style={{ fontWeight: '800', fontSize: 18, color: C.ink }}>{rupiah(total)}</Text>
          </View>
        </View>
      </Paper>

      <Paper>
        <Text style={st.h2}>Data pemegang tiket</Text>
        <Muted style={{ marginBottom: 12 }}>Nama dicocokkan dengan kartu identitas di gerbang.</Muted>
        <Field label="Nama lengkap" value={name} onChangeText={setName} maxLength={100} error={errors.customer_name} />
        <Field label="Nomor HP (WhatsApp)" value={phone} onChangeText={(v) => setPhone(v.replace(/[^\d+\s-]/g, ''))} keyboardType="phone-pad" placeholder="081234567890" error={errors.customer_phone} />
        <Field label="Nomor KTP / kartu pelajar (opsional)" value={idCard} onChangeText={(v) => setIdCard(v.replace(/\D/g, '').slice(0, 16))} keyboardType="number-pad" error={errors.customer_id_card} />

        <Text style={[st.h2, { marginTop: 6 }]}>Cara bayar</Text>
        {METHODS.map(([val, label, desc]) => (
          <Pressable key={val} onPress={() => setMethod(val)} style={[st.chip, { marginRight: 0, borderColor: method === val ? C.ink : '#c9c1ab', backgroundColor: method === val ? '#fffdf8' : 'transparent' }]}>
            <Text style={{ fontWeight: '700', color: C.ink }}>
              {method === val ? '◉ ' : '○ '}
              {label}
            </Text>
            <Muted>{desc}</Muted>
          </Pressable>
        ))}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
          <Switch value={agree} onValueChange={setAgree} trackColor={{ true: C.stamp, false: '#c9c1ab' }} />
          <Text style={{ flex: 1, color: C.ink, fontSize: 13 }}>Saya setuju tiket lunas tidak bisa dikembalikan dan pesanan batal otomatis bila tidak dibayar dalam 24 jam.</Text>
        </View>
        {errors.agree ? <Text style={st.error}>{errors.agree}</Text> : null}
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button label={`Buat pesanan · ${rupiah(total)}`} onPress={submit} busy={busy} style={{ marginTop: 14 }} />
      </Paper>
    </ScrollView>
  );
}
