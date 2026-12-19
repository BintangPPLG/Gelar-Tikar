import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, ApiError, session, User } from './api';

interface AuthCtx {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (b: { name: string; email: string; phone?: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

/** Aplikasi mobile khusus pembeli. Panitia dan petugas gerbang memakai web. */
const ONLY_CUSTOMER = 'Aplikasi mobile khusus pembeli. Akun panitia dan petugas gerbang memakai versi web.';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await session.load();
      if (saved) {
        try {
          const r = await api.me();
          if (r.user.role === 'customer') setUser(r.user);
          else await session.clear();
        } catch (e) {
          // Server mati: tetap pakai sesi tersimpan; token kedaluwarsa: keluar.
          if (e instanceof ApiError && e.status === 401) await session.clear();
          else setUser(saved);
        }
      }
      setReady(true);
    })();
  }, []);

  const accept = async (r: { token: string; user: User }) => {
    if (r.user.role !== 'customer') throw new ApiError(ONLY_CUSTOMER);
    await session.save(r.token, r.user);
    setUser(r.user);
  };

  return (
    <Ctx.Provider
      value={{
        user,
        ready,
        login: async (email, password) => accept(await api.login(email, password)),
        register: async (b) => accept(await api.register(b)),
        logout: async () => {
          await session.clear();
          setUser(null);
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth harus di dalam AuthProvider');
  return c;
}
