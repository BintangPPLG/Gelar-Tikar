// Klien API aplikasi mobile. Memakai backend yang SAMA dengan web (web-backend),
// jadi setiap booking dari HP langsung muncul di panel panitia web.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type OrderStatus = 'pending' | 'waiting_verification' | 'paid' | 'completed' | 'cancelled' | 'rejected' | 'expired';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: 'admin' | 'staff' | 'customer';
}

export interface TicketTier {
  id: number;
  event_id: number;
  name: string;
  price: number;
  total_quota: number;
  sold_count: number;
  description?: string;
  perks_json?: string[] | string;
  status: 'active' | 'closed' | 'sold_out';
}

export interface LineupSlot {
  id: number;
  artist_name?: string;
  genre?: string;
  stage_name: string;
  performance_time: string;
  day_number: number;
}

export interface Event {
  id: number;
  title: string;
  slug: string;
  description: string;
  venue_name: string;
  venue_address: string;
  event_date: string;
  end_date?: string;
  status: 'draft' | 'open' | 'closed' | 'sold_out';
  ticket_tiers?: TicketTier[];
  lineup?: LineupSlot[];
}

export interface StatusLog {
  id: number;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  actor_name?: string | null;
  actor_role?: string | null;
  note?: string | null;
  created_at: string;
}

export interface Order {
  id: number;
  order_code: string;
  event_id: number;
  event_title?: string;
  venue_name?: string;
  event_date?: string;
  total_amount: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_id_card?: string;
  status: OrderStatus;
  channel?: 'web' | 'mobile';
  created_at: string;
  expires_at?: string | null;
  checked_in_at?: string | null;
  items?: { id: number; tier_name?: string; valid_for?: string; ticket_code: string; quantity: number; unit_price: number; subtotal: number }[];
  payment?: {
    payment_method: 'qris' | 'virtual_account' | 'bank_transfer' | 'credit_card';
    payment_reference?: string;
    amount: number;
    status: string;
    sender_name?: string | null;
    sender_bank?: string | null;
    confirmed_at?: string | null;
  };
  history?: StatusLog[];
}

export class ApiError extends Error {
  constructor(message: string, public errors: Record<string, string> = {}, public status = 0) {
    super(message);
  }
}

const TOKEN_KEY = 'gt_token';
const USER_KEY = 'gt_user';
const URL_KEY = 'gt_api_url';

/**
 * Alamat backend. Di browser (expo web) cukup localhost. Di HP sungguhan (Expo Go),
 * isi dengan IP laptop di jaringan Wi-Fi yang sama, mis. http://192.168.1.10:5000/api
 * (bisa diubah di tab Akun, atau lewat EXPO_PUBLIC_API_URL di file .env).
 */
const DEFAULT_URL = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api');

let baseUrl = DEFAULT_URL;
let token: string | null = null;

// Semua permintaan menunggu sesi tersimpan selesai dibaca, supaya layar yang dibuka langsung
// (mis. dari tautan) tidak mengirim permintaan tanpa token.
let markLoaded: () => void = () => {};
const loaded = new Promise<void>((r) => (markLoaded = r));

export const session = {
  async load(): Promise<User | null> {
    try {
      const [t, u, url] = await AsyncStorage.multiGet([TOKEN_KEY, USER_KEY, URL_KEY]);
      token = t[1];
      if (url[1]) baseUrl = url[1];
      return u[1] ? JSON.parse(u[1]) : null;
    } finally {
      markLoaded();
    }
  },
  async save(t: string, user: User) {
    token = t;
    await AsyncStorage.multiSet([
      [TOKEN_KEY, t],
      [USER_KEY, JSON.stringify(user)],
    ]);
  },
  async clear() {
    token = null;
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },
  getUrl: () => baseUrl,
  async setUrl(url: string) {
    baseUrl = url.replace(/\/+$/, '');
    await AsyncStorage.setItem(URL_KEY, baseUrl);
  },
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  await loaded;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Client': 'mobile', // penanda: pesanan ini dibuat dari aplikasi mobile
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers as Record<string, string>),
      },
    });
  } catch {
    throw new ApiError(`Tidak bisa menghubungi server (${baseUrl}). Pastikan backend menyala dan alamat server di tab Akun benar.`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || `Permintaan gagal (${res.status}).`, data.errors || {}, res.status);
  return data as T;
}

const post = (body?: unknown) => ({ method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  login: (email: string, password: string) => request<{ token: string; user: User; message: string }>('/auth/login', post({ email, password })),
  register: (b: { name: string; email: string; phone?: string; password: string }) => request<{ token: string; user: User; message: string }>('/auth/register', post(b)),
  me: () => request<{ user: User }>('/auth/me'),

  events: () => request<{ data: Event[] }>('/events'),
  event: (idOrSlug: string | number) => request<{ data: Event }>(`/events/${idOrSlug}`),

  myOrders: () => request<{ data: Order[] }>('/orders'),
  order: (code: string) => request<{ data: Order }>(`/orders/${encodeURIComponent(code)}/sync`, post()),
  createOrder: (b: {
    event_id: number;
    tier_id: number;
    quantity: number;
    customer_name: string;
    customer_phone: string;
    customer_id_card?: string;
    payment_method: 'bank_transfer' | 'qris' | 'virtual_account';
  }) => request<{ data: Order; message: string }>('/orders', post(b)),
  confirm: (code: string, b: { sender_name: string; sender_bank: string; amount: number }) =>
    request<{ data: Order; message: string }>(`/orders/${encodeURIComponent(code)}/confirm`, post(b)),
  cancel: (code: string, reason?: string) => request<{ data: Order; message: string }>(`/orders/${encodeURIComponent(code)}/cancel`, post({ reason })),

  paymentConfig: () => request<{ data: { enabled: boolean; is_production: boolean } }>('/payments/config'),
  pay: (code: string) => request<{ data: { token: string } }>(`/orders/${encodeURIComponent(code)}/pay`, post()),
};
