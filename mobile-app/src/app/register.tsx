import { useState } from 'react';
import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import { checkEmail, checkName, checkPassword, checkPhone, collect, FieldErrors } from '../lib/validation';
import { Button, ErrorNote, Field, Muted, Paper, st } from '../components/ui';

export default function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', password2: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    setError('');
    const e = collect({
      name: checkName(f.name, 'Nama lengkap'),
      email: checkEmail(f.email),
      phone: checkPhone(f.phone, false),
      password: checkPassword(f.password),
      password2: f.password2 !== f.password ? 'Ulangi password dengan isi yang sama.' : null,
    });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await register({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), password: f.password });
      router.replace('/(tabs)');
    } catch (er: any) {
      if (er instanceof ApiError) setErrors(er.errors);
      setError(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
      <Paper>
        <Field label="Nama lengkap" value={f.name} onChangeText={set('name')} maxLength={100} error={errors.name} />
        <Field label="Email" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
        <Field label="Nomor HP (opsional)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" hint="Diawali 08, contoh 081234567890." error={errors.phone} />
        <Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry hint="Minimal 8 karakter, berisi huruf dan angka." error={errors.password} />
        <Field label="Ulangi password" value={f.password2} onChangeText={set('password2')} secureTextEntry error={errors.password2} />
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Button label="Daftar dan masuk" onPress={submit} busy={busy} />
        <Muted style={{ marginTop: 12 }}>Akun baru otomatis menjadi pembeli.</Muted>
      </Paper>
    </ScrollView>
  );
}
