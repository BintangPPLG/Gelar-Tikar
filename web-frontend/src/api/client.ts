const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  created_at?: string;
}

/** customer = pembeli, staff = petugas gerbang, admin = panitia. */
export type Role = 'admin' | 'staff' | 'customer';

/** Status booking, urut sesuai alur. */
export type OrderStatus = 'pending' | 'waiting_verification' | 'paid' | 'completed' | 'cancelled' | 'rejected' | 'expired';

export interface StatusLog {
  id: number;
  order_id: number;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  actor_name?: string | null;
  actor_role?: Role | 'system' | null;
  note?: string | null;
  created_at: string;
}

export interface Artist {
  id: number;
  name: string;
  genre: string;
  bio?: string;
  image_url?: string;
  spotify_url?: string;
  instagram_url?: string;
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
  event_id: number;
  artist_id: number;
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
  banner_url: string;
  venue_name: string;
  venue_address: string;
  event_date: string;
  end_date?: string;
  status: 'draft' | 'open' | 'closed' | 'sold_out';
  ticket_tiers?: TicketTier[];
  lineup?: LineupSlot[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  ticket_tier_id: number;
  tier_name?: string;
  valid_for?: string;
  ticket_code: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Payment {
  id: number;
  order_id: number;
  payment_method: 'qris' | 'virtual_account' | 'bank_transfer' | 'credit_card';
  payment_reference?: string;
  amount: number;
  proof_image_url?: string;
  status: 'pending' | 'verified' | 'rejected';
  payment_time?: string;
  verified_at?: string;
  sender_name?: string | null;
  sender_bank?: string | null;
  confirmed_at?: string | null;
}

export interface Order {
  id: number;
  order_code: string;
  user_id?: number | null;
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
  items?: OrderItem[];
  payment?: Payment;
  history?: StatusLog[];
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalOrders: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  waitingVerificationCount: number;
  checkedInCount: number;
  statusCounts: Record<OrderStatus, number>;
  channelCounts: { web: number; mobile: number };
  todayOrdersCount: number;
  rejectedOrdersCount: number;
  ticketsPaidThroughWeb: number;
  storage: 'mysql' | 'memory';
  totalTicketsSold: number;
  totalQuota: number;
  activeEventsCount: number;
  recentOrders: Order[];
  ticketTiers: TicketTier[];
}

export const TOKEN_KEY = 'gelartikar_token';
export const USER_KEY = 'gelartikar_user';

/** Error dari server. `errors` berisi pesan per kolom (dari validasi server). */
export class ApiError extends Error {
  constructor(message: string, public errors: Record<string, string> = {}, public status = 0) {
    super(message);
  }
}

// Request Helper
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || `Permintaan gagal (status ${response.status}).`, data.errors || {}, response.status);
  }

  return data;
}

// API Service
export const api = {
  // Auth
  auth: {
    register: (userData: { name: string; email: string; password: string; phone?: string }) =>
      request<{ success: boolean; message: string; token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    login: (credentials: { email: string; password: string }) =>
      request<{ success: boolean; message: string; token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    me: () => request<{ success: boolean; user: User }>('/auth/me'),
  },

  // Events
  events: {
    getAll: () => request<{ success: boolean; data: Event[] }>('/events'),
    getById: (idOrSlug: string | number) => request<{ success: boolean; data: Event }>(`/events/${idOrSlug}`),
    create: (data: Partial<Event>) =>
      request<{ success: boolean; message: string; data: Event }>('/events', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<Event>) =>
      request<{ success: boolean; message: string; data: Event }>(`/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    toggleSales: (id: number, status: 'open' | 'closed' | 'sold_out') =>
      request<{ success: boolean; message: string; data: Event }>(`/events/${id}/toggle-sales`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  // Tickets
  tickets: {
    getAll: (eventId?: number) =>
      request<{ success: boolean; data: TicketTier[] }>(eventId ? `/tickets?event_id=${eventId}` : '/tickets'),
    create: (data: Partial<TicketTier>) =>
      request<{ success: boolean; message: string; data: TicketTier }>('/tickets', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<TicketTier>) =>
      request<{ success: boolean; message: string; data: TicketTier }>(`/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      request<{ success: boolean; message: string }>(`/tickets/${id}`, {
        method: 'DELETE',
      }),
  },

  // Orders
  orders: {
    create: (orderData: {
      event_id: number;
      customer_name: string;
      customer_email: string;
      customer_phone: string;
      customer_id_card?: string;
      tier_id: number;
      quantity: number;
      payment_method: string;
    }) =>
      request<{ success: boolean; message: string; data: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData),
      }),
    getMyOrders: () => request<{ success: boolean; data: Order[] }>('/orders'),
    getByCode: (code: string) => request<{ success: boolean; data: Order }>(`/orders/${encodeURIComponent(code)}`),
    /** Sama dengan getByCode, tapi server ikut menanyakan status pembayaran ke Midtrans. */
    sync: (code: string) => request<{ success: boolean; data: Order }>(`/orders/${encodeURIComponent(code)}/sync`, { method: 'POST' }),
    pay: (code: string) => request<{ success: boolean; data: { token: string } }>(`/orders/${encodeURIComponent(code)}/pay`, { method: 'POST' }),
    /** Pembeli konfirmasi sudah transfer: pending → waiting_verification. */
    confirm: (code: string, body: { sender_name: string; sender_bank: string; amount: number }) =>
      request<{ success: boolean; message: string; data: Order }>(`/orders/${encodeURIComponent(code)}/confirm`, { method: 'POST', body: JSON.stringify(body) }),
    /** Pembeli membatalkan pesanan yang belum dibayar. */
    cancel: (code: string, reason?: string) =>
      request<{ success: boolean; message: string; data: Order }>(`/orders/${encodeURIComponent(code)}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
  },

  payments: {
    config: () =>
      request<{ success: boolean; data: { enabled: boolean; client_key: string; snap_url: string; is_production: boolean } }>('/payments/config'),
  },

  // Artists
  artists: {
    getAll: () => request<{ success: boolean; data: Artist[] }>('/artists'),
    create: (data: Partial<Artist>) =>
      request<{ success: boolean; message: string; data: Artist }>('/artists', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: number, data: Partial<Artist>) =>
      request<{ success: boolean; message: string; data: Artist }>(`/artists/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: number) =>
      request<{ success: boolean; message: string }>(`/artists/${id}`, {
        method: 'DELETE',
      }),
  },

  // Admin Control Center
  admin: {
    getDashboard: () => request<{ success: boolean; data: DashboardMetrics }>('/admin/dashboard'),
    getAllOrders: () => request<{ success: boolean; data: Order[] }>('/admin/orders'),
    verifyOrder: (id: number, status: 'verified' | 'rejected', note?: string) =>
      request<{ success: boolean; message: string; data: Order }>(`/admin/orders/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      }),
    getUsers: () => request<{ success: boolean; data: User[] }>('/admin/users'),
    setRole: (id: number, role: Role) =>
      request<{ success: boolean; message: string; data: User }>(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  },

  // Petugas gerbang
  staff: {
    lookup: (code: string) => request<{ success: boolean; data: Order }>(`/staff/tickets/${encodeURIComponent(code)}`),
    checkIn: (code: string) => request<{ success: boolean; message: string; data: Order }>('/staff/checkin', { method: 'POST', body: JSON.stringify({ code }) }),
    recent: () => request<{ success: boolean; data: Order[] }>('/staff/checkins'),
  },
};
