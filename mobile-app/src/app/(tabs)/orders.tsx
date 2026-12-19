import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api, Order, OrderStatus } from '../../lib/api';
import { cityOf, dateTime, rupiah } from '../../lib/format';
import { Button, C, ErrorNote, Loading, Muted, Paper, Stamp, st } from '../../components/ui';

const GROUPS: { title: string; status: OrderStatus[]; note: string }[] = [
  { title: 'Perlu dibayar', status: ['pending'], note: 'Bayar & konfirmasi sebelum batas 24 jam.' },
  { title: 'Menunggu verifikasi', status: ['waiting_verification'], note: 'Panitia sedang mencocokkan pembayaranmu.' },
  { title: 'Tiket aktif', status: ['paid'], note: 'Buka untuk menampilkan kode QR di gerbang.' },
  { title: 'Selesai', status: ['completed'], note: 'Sudah check-in di gerbang.' },
  { title: 'Batal, ditolak, kedaluwarsa', status: ['cancelled', 'rejected', 'expired'], note: 'Kuota tiketnya sudah dikembalikan.' },
];

/** Semua booking milik akun, dikelompokkan per status. */
export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => {
    try {
      setError('');
      setOrders((await api.myOrders()).data);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ScrollView
      style={st.screen}
      contentContainerStyle={st.pad}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={C.chalk} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {!orders && !error && <Loading light />}
      {orders?.length === 0 && (
        <Paper>
          <Text style={st.h2}>Belum ada pesanan</Text>
          <Muted>Pilih acara dan kategori tiket; pesananmu muncul di sini.</Muted>
          <Button label="Lihat acara" onPress={() => router.navigate('/(tabs)')} style={{ marginTop: 14 }} />
        </Paper>
      )}
      {orders &&
        GROUPS.map((g) => {
          const list = orders.filter((o) => g.status.includes(o.status));
          if (!list.length) return null;
          return (
            <View key={g.title} style={{ marginBottom: 10 }}>
              <Text style={{ color: C.chalk, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' }}>
                {g.title} · {list.length}
              </Text>
              <Muted light style={{ marginBottom: 8 }}>
                {g.note}
              </Muted>
              {list.map((o) => (
                <Pressable key={o.id} onPress={() => router.push(`/order/${o.order_code}`)}>
                  <Paper style={{ paddingVertical: 14 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink, flex: 1 }}>{cityOf(o.event_title || '')}</Text>
                      <Stamp status={o.status} />
                    </View>
                    <Muted>
                      {o.items?.[0]?.tier_name} × {o.items?.reduce((s, i) => s + i.quantity, 0)} · {rupiah(o.total_amount)}
                    </Muted>
                    <Muted>
                      {o.order_code} · {dateTime(o.created_at)}
                    </Muted>
                  </Paper>
                </Pressable>
              ))}
            </View>
          );
        })}
    </ScrollView>
  );
}
