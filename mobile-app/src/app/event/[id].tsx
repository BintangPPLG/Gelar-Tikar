import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { api, Event } from '../../lib/api';
import { cityOf, dateRange, rupiah } from '../../lib/format';
import { C, ErrorNote, Loading, Muted, Paper, st } from '../../components/ui';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ev, setEv] = useState<Event | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .event(String(id))
      .then((r) => setEv(r.data))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error)
    return (
      <View style={[st.screen, st.pad]}>
        <ErrorNote>{error}</ErrorNote>
      </View>
    );
  if (!ev) return <View style={st.screen}><Loading light /></View>;

  const days = Array.from(new Set((ev.lineup || []).map((l) => l.day_number)));

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad}>
      <Stack.Screen options={{ title: cityOf(ev.title) }} />
      <Text style={{ color: C.chalk, fontSize: 28, fontWeight: '800', letterSpacing: 2, textTransform: 'uppercase' }}>{cityOf(ev.title)}</Text>
      <Muted light>
        {dateRange(ev.event_date, ev.end_date)} · {ev.venue_name}
      </Muted>
      <Muted light style={{ marginTop: 8, marginBottom: 16 }}>
        {ev.description}
      </Muted>

      <Text style={{ color: C.chalk, fontWeight: '800', letterSpacing: 1, marginBottom: 8 }}>KATEGORI TIKET</Text>
      {(ev.ticket_tiers || []).map((t) => {
        const left = Math.max(0, t.total_quota - t.sold_count);
        const can = ev.status === 'open' && t.status === 'active' && left > 0;
        return (
          <Pressable key={t.id} disabled={!can} onPress={() => router.push(`/book/${t.id}?event=${ev.slug}`)}>
            <Paper style={!can ? { opacity: 0.6 } : undefined}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink, flex: 1 }}>{t.name}</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{rupiah(t.price)}</Text>
              </View>
              {t.description ? <Muted>{t.description}</Muted> : null}
              <Muted style={{ marginTop: 6 }}>{can ? `Sisa ${left.toLocaleString('id-ID')} dari ${t.total_quota.toLocaleString('id-ID')}` : left === 0 ? 'Kuota habis' : 'Tidak dijual'}</Muted>
              {can && <Text style={{ marginTop: 8, color: C.stamp, fontWeight: '700' }}>Pesan kategori ini →</Text>}
            </Paper>
          </Pressable>
        );
      })}

      {days.length > 0 && (
        <>
          <Text style={{ color: C.chalk, fontWeight: '800', letterSpacing: 1, marginVertical: 8 }}>JADWAL</Text>
          {days.map((d) => (
            <Paper key={d} warm style={{ paddingVertical: 12 }}>
              <Text style={{ fontWeight: '700', color: C.ink, marginBottom: 4 }}>Hari {d}</Text>
              {(ev.lineup || [])
                .filter((l) => l.day_number === d)
                .map((l) => (
                  <Text key={l.id} style={{ color: C.ink, paddingVertical: 2 }}>
                    {l.performance_time} · {l.artist_name} <Text style={{ color: C.inkSoft }}>({l.stage_name})</Text>
                  </Text>
                ))}
            </Paper>
          ))}
        </>
      )}
    </ScrollView>
  );
}
