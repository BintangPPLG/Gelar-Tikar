import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import { checkEmail, collect, FieldErrors } from '../lib/validation';
import { Button, C, ErrorNote, Field, Muted, Paper, st } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    const e = collect({ email: checkEmail(email), password: password ? null : 'Password wajib diisi.' });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace('/(tabs)');
    } catch (er: any) {
      if (er instanceof ApiError) setErrors(er.errors);
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={st.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[st.pad, { paddingTop: 40 }]} keyboardShouldPersistTaps="handled">
          <Text style={{ color: C.chalk, fontSize: 34, fontWeight: '800', letterSpacing: 3 }}>GELAR TIKAR</Text>
          <Muted light style={{ marginTop: 6, marginBottom: 24 }}>
            Festival band dan indie lokal. Masuk untuk memesan tiket, membayar, dan menyimpan e-tiket di HP.
          </Muted>
          <Paper>
            <Text style={st.h2}>Masuk</Text>
            <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" error={errors.email} />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" error={errors.password} />
            {error ? <ErrorNote>{error}</ErrorNote> : null}
            <Button label="Masuk" onPress={submit} busy={busy} />
            <Pressable onPress={() => router.push('/register')} style={{ marginTop: 16 }}>
              <Text style={{ color: C.ink, textDecorationLine: 'underline' }}>Belum punya akun? Daftar</Text>
            </Pressable>
          </Paper>
          <View style={{ marginTop: 4 }}>
            <Muted light>Akun contoh pembeli:</Muted>
            <Pressable
              onPress={() => {
                setEmail('raditya@example.com');
                setPassword('User12345!');
              }}
            >
              <Text style={{ color: C.chalk, textDecorationLine: 'underline', marginTop: 4 }}>Isi raditya@example.com</Text>
            </Pressable>
            <Muted light style={{ marginTop: 12 }}>
              Aplikasi ini khusus pembeli. Panitia dan petugas gerbang memakai versi web.
            </Muted>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
