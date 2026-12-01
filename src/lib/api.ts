import type {
  AnalyticsSnapshot,
  CreateOrderInput,
  Kategori,
  Menu,
  Pelanggan,
  PesananLengkap,
  StatusPesanan,
} from '../types';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () =>
    requestJson<{ ok: boolean; database: 'supabase' | 'local'; vercelReady: boolean }>('/api/health'),

  getKategori: () => requestJson<Kategori[]>('/api/kategori'),

  getMenu: () => requestJson<Menu[]>('/api/menu'),

  getPesanan: (q?: string) =>
    requestJson<PesananLengkap[]>(q ? `/api/pesanan?q=${encodeURIComponent(q)}` : '/api/pesanan'),

  createOrder: (payload: CreateOrderInput) =>
    requestJson<PesananLengkap>('/api/pesanan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAnalytics: () => requestJson<AnalyticsSnapshot>('/api/analytics'),

  getSchemaSql: async () => {
    const res = await fetch('/api/schema-sql');
    if (!res.ok) throw new Error('Gagal memuat schema.sql');
    return res.text();
  },

  // Admin auth
  getAdminAuthStatus: () =>
    requestJson<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }>('/api/admin/auth-status'),

  setupAdminPassword: (password: string) =>
    requestJson<{ token: string }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  loginAdmin: (password: string) =>
    requestJson<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  verifyAdminToken: (token: string) =>
    requestJson<{ valid: boolean }>('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  // Admin mutations
  createMenu: (token: string, payload: Omit<Menu, 'id_menu'>) =>
    requestJson<Menu>('/api/admin/menu', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateMenu: (token: string, idMenu: number, patch: Partial<Omit<Menu, 'id_menu'>>) =>
    requestJson<Menu>(`/api/admin/menu/${idMenu}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    }),

  deleteMenu: (token: string, idMenu: number) =>
    requestJson<{ ok: boolean }>(`/api/admin/menu/${idMenu}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateOrderStatus: (token: string, idPesanan: number, status: StatusPesanan) =>
    requestJson<PesananLengkap>(`/api/admin/pesanan/${idPesanan}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    }),

  getPelanggan: (token: string) =>
    requestJson<Array<Pelanggan & { jumlah_pesanan: number; total_belanja: number }>>('/api/admin/pelanggan', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  deletePelanggan: (token: string, idPelanggan: number) =>
    requestJson<{ ok: boolean }>(`/api/admin/pelanggan/${idPelanggan}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
