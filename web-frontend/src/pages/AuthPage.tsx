import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';
import { go, href } from '../lib/router';
import { checkEmail, checkName, checkPassword, checkPhone, collect, FieldErrors, passwordStrength } from '../lib/validation';
import { BoardText, ErrorNote, Field, Paper, cx } from '../components/ui';

const STRENGTH = ['Sangat lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat kuat'];

export function AuthPage({ mode, next }: { mode: 'masuk' | 'daftar'; next?: string }) {
  const { login, register, isLoggedIn, user } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const target = next && next.startsWith('/') ? next : '/';
  const qs = next ? `?next=${encodeURIComponent(next)}` : '';

  // Sudah masuk: lanjutkan ke halaman sesuai peran (panitia → panel, petugas → gerbang).
  useEffect(() => {
    if (!isLoggedIn) return;
    if (user?.role === 'admin' && !next) go('/admin');
    else if (user?.role === 'staff') go('/petugas');
    else go(target);
  }, [isLoggedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setError('');
    setErrors({});
  }, [mode]);

  const validate = () => {
    const e =
      mode === 'daftar'
        ? collect({
            name: checkName(name, 'Nama lengkap'),
            email: checkEmail(email),
            phone: checkPhone(phone, false),
            password: checkPassword(password),
            password2: password2 !== password ? 'Ulangi password dengan isi yang sama.' : null,
          })
        : collect({ email: checkEmail(email), password: password ? null : 'Password wajib diisi.' });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      if (mode === 'masuk') await login({ email: email.trim(), password });
      else await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim() });
    } catch (err: any) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrors(err.errors);
      setError(err.message || 'Gagal. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (who: 'pembeli' | 'petugas' | 'panitia') => {
    const demo = {
      pembeli: ['raditya@example.com', 'User12345!'],
      petugas: ['petugas@gelartikar.id', 'Petugas12345!'],
      panitia: ['admin@gelartikar.id', 'Admin12345!'],
    }[who];
    setEmail(demo[0]);
    setPassword(demo[1]);
    setErrors({});
  };

  const strength = passwordStrength(password);

  return (
    <div className="mx-auto grid max-w-page items-start gap-10 px-4 pt-8 sm:px-6 lg:grid-cols-12">
      <div className="lg:col-span-5 lg:pt-6">
        <BoardText as="h1" text={mode === 'masuk' ? 'Masuk' : 'Daftar akun'} className="b-lg block" />
        <p className="mt-2 max-w-[40ch] text-chalk-dim">
          {next
            ? 'Masuk dulu supaya pesanan tercatat di akunmu. Setelah itu kamu langsung kembali ke halaman pemesanan.'
            : 'Satu halaman masuk untuk tiga peran: pembeli, petugas gerbang, dan panitia. Halaman yang terbuka setelah masuk menyesuaikan peran akunmu.'}
        </p>
        {mode === 'daftar' && <p className="mt-3 max-w-[40ch] text-[0.875rem] text-chalk-dim">Akun baru selalu menjadi pembeli. Peran petugas dan panitia diberikan oleh panitia.</p>}
      </div>

      <Paper pin pinAt="50%" className="px-5 pb-7 pt-8 sm:px-8 lg:col-span-6 lg:col-start-7">
        <div className="mb-6 grid grid-cols-2 border border-[#c9c1ab] p-1" role="tablist">
          {(['masuk', 'daftar'] as const).map((m) => (
            <a
              key={m}
              role="tab"
              aria-selected={mode === m}
              href={href(`/${m}${qs}`)}
              className={cx('py-2 text-center text-[0.9375rem] no-underline', mode === m ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink')}
            >
              {m === 'masuk' ? 'Masuk' : 'Daftar'}
            </a>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-5" noValidate>
          {mode === 'daftar' && (
            <Field label="Nama lengkap" id="nama" error={errors.name}>
              <input id="nama" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={100} aria-invalid={!!errors.name} />
            </Field>
          )}
          <Field label="Email" id="email" error={errors.email}>
            <input id="email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={150} aria-invalid={!!errors.email} />
          </Field>
          {mode === 'daftar' && (
            <Field label="Nomor HP (WhatsApp)" id="hp" hint="Opsional. Diawali 08, contoh 081234567890." error={errors.phone}>
              <input id="hp" className="field tnum" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))} autoComplete="tel" maxLength={18} aria-invalid={!!errors.phone} />
            </Field>
          )}
          <Field label="Password" id="pw" hint={mode === 'daftar' ? 'Minimal 8 karakter, berisi huruf dan angka.' : undefined} error={errors.password}>
            <input
              id="pw"
              type="password"
              className="field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'}
              maxLength={72}
              aria-invalid={!!errors.password}
            />
          </Field>
          {mode === 'daftar' && password && (
            <div aria-live="polite">
              <div className="flex gap-1" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={cx('h-1 flex-1', i < strength ? (strength >= 3 ? 'bg-ink' : 'bg-stamp') : 'bg-paper-warm')} />
                ))}
              </div>
              <p className="mt-1 text-[0.8125rem] text-ink-soft">Kekuatan password: {STRENGTH[strength]}</p>
            </div>
          )}
          {mode === 'daftar' && (
            <Field label="Ulangi password" id="pw2" error={errors.password2}>
              <input id="pw2" type="password" className="field" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" maxLength={72} aria-invalid={!!errors.password2} />
            </Field>
          )}

          {error && <ErrorNote>{error}</ErrorNote>}

          <button type="submit" className="btn btn-stamp w-full" disabled={busy}>
            {busy ? 'Memproses…' : mode === 'masuk' ? 'Masuk' : 'Daftar dan masuk'}
          </button>
        </form>

        {mode === 'masuk' && (
          <div className="mt-7 border-t rule pt-5 text-[0.875rem] text-ink-soft">
            <p>Akun contoh untuk demo (satu per peran):</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-line btn-sm" onClick={() => fillDemo('pembeli')}>
                Pembeli
              </button>
              <button type="button" className="btn btn-line btn-sm" onClick={() => fillDemo('petugas')}>
                Petugas gerbang
              </button>
              <button type="button" className="btn btn-line btn-sm" onClick={() => fillDemo('panitia')}>
                Panitia (admin)
              </button>
            </div>
          </div>
        )}
      </Paper>
    </div>
  );
}
