// Komponen tampilan aplikasi mobile. Warna mengikuti web Gelar Tikar:
// beludru hijau, kertas krem, tinta hitam, dan satu merah stempel.
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import type { OrderStatus, StatusLog } from '../lib/api';
import { dateTime } from '../lib/format';

export const C = {
  felt: '#1f3a2e',
  feltDeep: '#172c23',
  feltLine: '#2f5142',
  chalk: '#f1ede2',
  chalkDim: '#b9c4b8',
  paper: '#f5f2ea',
  paperWarm: '#ebe5d6',
  ink: '#1b1b18',
  inkSoft: '#5f5b50',
  line: '#d6cfbd',
  stamp: '#b83a24',
};

export const STATUS_TEXT: Record<OrderStatus, string> = {
  pending: 'Menunggu pembayaran',
  waiting_verification: 'Menunggu verifikasi',
  paid: 'Lunas · e-tiket aktif',
  completed: 'Selesai · sudah masuk',
  cancelled: 'Dibatalkan',
  rejected: 'Ditolak',
  expired: 'Kedaluwarsa',
};

const STAMP: Record<OrderStatus, { label: string; tone: 'wait' | 'ok' | 'bad' }> = {
  pending: { label: 'MENUNGGU BAYAR', tone: 'wait' },
  waiting_verification: { label: 'MENUNGGU VERIFIKASI', tone: 'wait' },
  paid: { label: 'LUNAS', tone: 'ok' },
  completed: { label: 'SELESAI', tone: 'ok' },
  cancelled: { label: 'DIBATALKAN', tone: 'bad' },
  rejected: { label: 'DITOLAK', tone: 'bad' },
  expired: { label: 'KEDALUWARSA', tone: 'bad' },
};

export function Stamp({ status }: { status: OrderStatus }) {
  const s = STAMP[status];
  return (
    <View
      style={[
        st.stamp,
        s.tone === 'wait' && { borderStyle: 'dashed', borderColor: C.ink },
        s.tone !== 'wait' && { borderColor: C.stamp },
      ]}
    >
      <Text style={[st.stampText, { color: s.tone === 'wait' ? C.ink : C.stamp }, s.tone === 'bad' && { textDecorationLine: 'line-through' }]}>{s.label}</Text>
    </View>
  );
}

export function Paper({ children, style, warm }: { children: React.ReactNode; style?: ViewStyle; warm?: boolean }) {
  return <View style={[st.paper, warm && { backgroundColor: C.paperWarm }, style]}>{children}</View>;
}

export function Title({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return <Text style={[st.title, light && { color: C.chalk }]}>{children}</Text>;
}

export function Muted({ children, light, style }: { children: React.ReactNode; light?: boolean; style?: any }) {
  return <Text style={[st.muted, light && { color: C.chalkDim }, style]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  kind = 'stamp',
  busy,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'stamp' | 'ink' | 'line' | 'chalk';
  busy?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg = { stamp: C.stamp, ink: C.ink, line: 'transparent', chalk: 'transparent' }[kind];
  const fg = { stamp: '#fff', ink: C.paper, line: C.ink, chalk: C.chalk }[kind];
  const border = kind === 'line' ? C.ink : kind === 'chalk' ? C.chalk : bg;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [st.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[st.btnText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, error, hint, ...input }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={st.label}>{label}</Text>
      <TextInput placeholderTextColor="#9a9484" {...input} style={[st.input, !!error && { borderColor: C.stamp }, input.style]} />
      {error ? <Text style={st.error}>{error}</Text> : hint ? <Text style={st.hint}>{hint}</Text> : null}
    </View>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <View style={st.errorBox}>
      <Text style={{ color: C.stamp }}>{children}</Text>
    </View>
  );
}

export function Loading({ light }: { light?: boolean }) {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={light ? C.chalk : C.ink} />
    </View>
  );
}

/** Jalur status 4 langkah: Dibuat → Pembayaran → Diverifikasi → Check-in. */
export function StatusTrack({ status }: { status: OrderStatus }) {
  const done: Record<OrderStatus, number> = { pending: 1, waiting_verification: 2, paid: 3, completed: 4, cancelled: 1, expired: 1, rejected: 2 };
  const stopped = status === 'cancelled' || status === 'rejected' || status === 'expired';
  const n = done[status];
  const steps = ['Dibuat', 'Pembayaran', 'Diverifikasi', 'Check-in'];
  return (
    <View style={st.track}>
      {steps.map((label, i) => {
        const isDone = i < n;
        const cur = !stopped && i === n;
        const bad = stopped && i === n;
        return (
          <View key={label} style={{ flex: 1 }}>
            <View style={[st.dot, isDone && { backgroundColor: C.chalk }, cur && { backgroundColor: C.chalkDim, borderWidth: 3, borderColor: C.feltLine }, bad && { backgroundColor: C.stamp }]} />
            <Text style={[st.trackText, (isDone || cur || bad) && { color: C.chalk }]}>{bad ? STATUS_TEXT[status] : label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const ROLE: Record<string, string> = { customer: 'Pembeli', staff: 'Petugas', admin: 'Panitia', system: 'Sistem' };

export function History({ history }: { history?: StatusLog[] }) {
  if (!history?.length) return null;
  return (
    <View style={{ borderLeftWidth: 1, borderLeftColor: C.line, paddingLeft: 14, marginTop: 8 }}>
      {history.map((h, i) => (
        <View key={i} style={{ marginBottom: 12 }}>
          <View style={st.histDot} />
          <Text style={{ fontWeight: '600', color: C.ink }}>{STATUS_TEXT[h.to_status]}</Text>
          <Text style={st.hint}>
            {dateTime(h.created_at)} · {ROLE[h.actor_role || 'system']}
          </Text>
          {h.note ? <Text style={{ color: C.ink, fontSize: 13 }}>{h.note}</Text> : null}
        </View>
      ))}
    </View>
  );
}

export function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
      <Text style={{ width: 110, color: C.inkSoft }}>{k}</Text>
      <Text style={{ flex: 1, color: C.ink }}>{v}</Text>
    </View>
  );
}

export const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.felt },
  pad: { padding: 18, paddingBottom: 48 },
  paper: { backgroundColor: C.paper, padding: 18, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: 1, color: C.ink, textTransform: 'uppercase' },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 6 },
  muted: { color: C.inkSoft, fontSize: 14, lineHeight: 20 },
  label: { color: C.ink, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#c9c1ab', backgroundColor: '#fffdf8', paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: C.ink },
  hint: { color: C.inkSoft, fontSize: 12, marginTop: 4 },
  error: { color: C.stamp, fontSize: 13, marginTop: 4 },
  errorBox: { borderWidth: 1, borderColor: C.stamp, padding: 12, marginVertical: 10, backgroundColor: '#fff6f3' },
  btn: { borderWidth: 1.5, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontWeight: '700', fontSize: 15 },
  stamp: { borderWidth: 1.5, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  stampText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  track: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.feltLine, marginTop: 14, marginBottom: 18 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.feltLine, marginTop: -5 },
  trackText: { color: C.chalkDim, fontSize: 12, marginTop: 8, paddingRight: 4 },
  histDot: { position: 'absolute', left: -19, top: 5, width: 9, height: 9, borderRadius: 5, backgroundColor: C.ink },
  chip: { borderWidth: 1, borderColor: '#c9c1ab', paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, marginBottom: 8 },
});
