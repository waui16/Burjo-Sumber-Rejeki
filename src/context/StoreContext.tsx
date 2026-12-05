import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { getSupabaseClient, isClientSupabaseConfigured } from '../lib/supabase';
import type {
  AnalyticsSnapshot,
  CreateOrderInput,
  Kategori,
  Menu,
  PesananLengkap,
  RealtimeEventMessage,
} from '../types';

export type AppPage = 'beranda' | 'menu' | 'pesanan' | 'login';

export interface CartItem {
  menu: Menu;
  jumlah: number;
}

interface StoreContextValue {
  page: AppPage;
  navigate: (nextPage: AppPage, options?: { kategoriId?: number | null }) => void;
  kategori: Kategori[];
  menu: Menu[];
  pesanan: PesananLengkap[];
  analytics: AnalyticsSnapshot | null;
  loading: boolean;
  error: string | null;
  realtimeConnected: boolean;
  realtimeSource: 'supabase' | 'websocket' | 'polling';
  selectedKategoriId: number | null;
  setSelectedKategoriId: (id: number | null) => void;
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Menu, qty?: number) => void;
  updateCartQty: (idMenu: number, qty: number) => void;
  removeFromCart: (idMenu: number) => void;
  clearCart: () => void;
  submitOrder: (input: Omit<CreateOrderInput, 'items'>) => Promise<PesananLengkap>;
  lastOrderId: number | null;
  setLastOrderId: (id: number | null) => void;
  refreshAll: () => Promise<void>;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function pathToPage(pathname: string): AppPage {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/menu') return 'menu';
  if (clean === '/pesanan') return 'pesanan';
  if (clean === '/login' || clean === '/admin') return 'login';
  return 'beranda';
}

function pageToPath(page: AppPage): string {
  switch (page) {
    case 'menu':
      return '/menu';
    case 'pesanan':
      return '/pesanan';
    case 'login':
      return '/login';
    default:
      return '/';
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [page, setPage] = useState<AppPage>(() => pathToPage(window.location.pathname));
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [menu, setMenu] = useState<Menu[]>([]);
  const [pesanan, setPesanan] = useState<PesananLengkap[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedKategoriId, setSelectedKategoriId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<number | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [realtimeSource, setRealtimeSource] = useState<'supabase' | 'websocket' | 'polling'>('websocket');

  const refreshLockRef = useRef(false);
  const refreshPendingRef = useRef(false);

  const refreshAll = useCallback(async () => {
    // Jika sedang memuat, tandai agar dimuat ulang sekali lagi setelah selesai
    // (supaya perubahan stok yang datang belakangan tidak terlewat).
    if (refreshLockRef.current) {
      refreshPendingRef.current = true;
      return;
    }
    refreshLockRef.current = true;
    do {
    refreshPendingRef.current = false;
    try {
      const [katData, menuData, pesananData, analyticsData] = await Promise.all([
        api.getKategori(),
        api.getMenu(),
        api.getPesanan(),
        api.getAnalytics(),
      ]);
      setKategori(katData);
      setMenu(menuData);
      setPesanan(pesananData);
      setAnalytics(analyticsData);
      setError(null);

      // Sync cart items with latest menu prices/stock
      setCart((prev) =>
        prev
          .map((ci) => {
            const latest = menuData.find((m) => m.id_menu === ci.menu.id_menu);
            if (!latest || latest.stok <= 0) return null;
            return {
              menu: latest,
              jumlah: Math.min(ci.jumlah, latest.stok),
            };
          })
          .filter((x): x is CartItem => x !== null)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data sistem.');
    } finally {
      setLoading(false);
    }
    } while (refreshPendingRef.current);
    refreshLockRef.current = false;
  }, []);

  // Browser history sync
  useEffect(() => {
    const onPopState = () => {
      setPage(pathToPage(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPage: AppPage, options?: { kategoriId?: number | null }) => {
    if (options && 'kategoriId' in options) {
      setSelectedKategoriId(options.kategoriId ?? null);
    }
    const targetPath = pageToPath(nextPage);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Initial load
  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Real-time connection: Supabase Realtime (if configured) + WebSocket /ws
  useEffect(() => {
    const sb = getSupabaseClient();
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let unmounted = false;

    if (isClientSupabaseConfigured && sb) {
      setRealtimeSource('supabase');
      const channel = sb
        .channel('burjo-sumber-rejeki-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'menu' }, () => {
          void refreshAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pesanan' }, () => {
          void refreshAll();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pembayaran' }, () => {
          void refreshAll();
        })
        .subscribe((status) => {
          if (!unmounted) {
            setRealtimeConnected(status === 'SUBSCRIBED');
          }
        });

      return () => {
        unmounted = true;
        void sb.removeChannel(channel);
      };
    }

    // WebSocket fallback to Express server /ws
    const connectWs = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      try {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          if (!unmounted) {
            setRealtimeConnected(true);
            setRealtimeSource('websocket');
          }
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data) as RealtimeEventMessage | { type: 'connected' };
            if (msg.type !== 'connected') {
              void refreshAll();
            }
          } catch {
            // ignore non-json message
          }
        };
        ws.onclose = () => {
          if (!unmounted) {
            setRealtimeConnected(false);
            reconnectTimer = window.setTimeout(connectWs, 3000);
          }
        };
        ws.onerror = () => {
          if (!unmounted) {
            setRealtimeConnected(false);
          }
        };
      } catch {
        setRealtimeSource('polling');
      }
    };

    connectWs();

    return () => {
      unmounted = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [refreshAll]);

  const addToCart = useCallback((item: Menu, qty = 1) => {
    if (item.stok <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.menu.id_menu === item.id_menu);
      if (existing) {
        const nextQty = Math.min(existing.jumlah + qty, item.stok);
        return prev.map((c) => (c.menu.id_menu === item.id_menu ? { ...c, menu: item, jumlah: nextQty } : c));
      }
      return [...prev, { menu: item, jumlah: Math.min(qty, item.stok) }];
    });
  }, []);

  const updateCartQty = useCallback((idMenu: number, qty: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.menu.id_menu !== idMenu) return c;
          if (qty <= 0) return null;
          return { ...c, jumlah: Math.min(qty, c.menu.stok) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  }, []);

  const removeFromCart = useCallback((idMenu: number) => {
    setCart((prev) => prev.filter((c) => c.menu.id_menu !== idMenu));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const submitOrder = useCallback(
    async (input: Omit<CreateOrderInput, 'items'>) => {
      const created = await api.createOrder({
        ...input,
        items: cart.map((c) => ({ id_menu: c.menu.id_menu, jumlah: c.jumlah })),
      });
      setCart([]);
      setCartOpen(false);
      setLastOrderId(created.id_pesanan);
      await refreshAll();
      navigate('pesanan');
      return created;
    },
    [cart, navigate, refreshAll]
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.jumlah, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.menu.harga * item.jumlah, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        page,
        navigate,
        kategori,
        menu,
        pesanan,
        analytics,
        loading,
        error,
        realtimeConnected,
        realtimeSource,
        selectedKategoriId,
        setSelectedKategoriId,
        cart,
        cartCount,
        cartTotal,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        submitOrder,
        lastOrderId,
        setLastOrderId,
        refreshAll,
        adminToken,
        setAdminToken,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore harus digunakan di dalam StoreProvider.');
  return ctx;
}
