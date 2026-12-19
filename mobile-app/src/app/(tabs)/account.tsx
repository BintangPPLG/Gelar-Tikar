import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { api, session } from '../../lib/api';
import { Button, Field, Muted, Paper, Row, st } from '../../components/ui';

export default function Account() {
  const { user, logout } = useAuth();
  const [url, setUrl] = useState(session.getUrl());
  const [msg, setMsg] = useState('');

  const saveUrl = async () => {
    await session.setUrl(url.trim());
    try {
      await api.events();
      setMsg('Tersambung ke server.');
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
      <Paper>
        <Text style={st.h2}>{user?.name}</Text>
        <Row k="Email" v={user?.email} />
        <Row k="Nomor HP" v={user?.phone || '-'} />
        <Row k="Peran" v="Pembeli" />
        <Button
          label="Keluar"
          kind="line"
          style={{ marginTop: 14 }}
          onPress={async () => {
            await logout();
            router.replace('/login');
          }}
        />
      </Paper>
      <Paper warm>
        <Text style={st.h2}>Alamat server</Text>
        <Muted style={{ marginBottom: 10 }}>
          Untuk HP sungguhan (Expo Go), isi dengan IP laptop yang menjalankan backend, di Wi-Fi yang sama. Contoh: http://192.168.1.10:5000/api
        </Muted>
        <Field label="URL API" value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" />
        <Button label="Simpan & tes koneksi" kind="ink" onPress={saveUrl} />
        {msg ? <Muted style={{ marginTop: 10 }}>{msg}</Muted> : null}
      </Paper>
    </ScrollView>
  );
}
