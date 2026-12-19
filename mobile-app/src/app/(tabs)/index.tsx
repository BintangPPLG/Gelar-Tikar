import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api, Event } from '../../lib/api';
import { cityOf, dateRange, rupiah } from '../../lib/format';
import { C, ErrorNote, Loading, Muted, Paper, st } from '../../components/ui';

/** Daftar acara Gelar Tikar beserta harga termurah. */
export default function Events() {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      setEvents((await api.events()).data);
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
      <Text style={{ color: C.chalk, fontSize: 26, fontWeight: '800', letterSpacing: 2 }}>GELAR TIKAR 2027</Text>
      <Muted light style={{ marginBottom: 18 }}>Pilih kota, lalu kategori tiket.</Muted>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {!events && !error && <Loading light />}
      {events?.map((e) => {
        const tiers = e.ticket_tiers || [];
        const min = tiers.length ? Math.min(...tiers.map((t) => t.price)) : 0;
        const open = e.status === 'open';
        return (
          <Pressable key={e.id} onPress={() => router.push(`/event/${e.slug}`)}>
            <Paper>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text style={[st.title, { fontSize: 24 }]}>{cityOf(e.title)}</Text>
                <Text style={{ color: open ? C.ink : C.stamp, fontSize: 12, fontWeight: '700' }}>{open ? 'DIJUAL' : 'DITUTUP'}</Text>
              </View>
              <Muted>
                {dateRange(e.event_date, e.end_date)} · {e.venue_name}
              </Muted>
              <Text style={{ marginTop: 10, color: C.ink }}>
                {tiers.length} kategori · mulai <Text style={{ fontWeight: '700' }}>{rupiah(min)}</Text>
              </Text>
              <Text style={{ marginTop: 8, color: C.ink, textDecorationLine: 'underline' }}>Lihat tiket →</Text>
            </Paper>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
