import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Radio,
  Trash2,
  Upload,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { resolveMenuImageSrc } from '../components/MenuImage';
import { useStore } from '../context/StoreContext';
import { api, formatRupiah } from '../lib/api';
import type { Menu, Pelanggan, StatusPesanan } from '../types';

type AdminTab = 'pesanan' | 'menu' | 'pelanggan';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Memperkecil foto agar ringan disimpan di database (maks 800px, JPEG).
function compressImage(file: File, maxSize = 800, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gambar tidak dapat dibaca'));
    };
    img.src = url;
  });
}

export function AdminPage() {
  const {
    kategori,
    menu,
    pesanan,
    analytics,
    realtimeConnected,
    realtimeSource,
    refreshAll,
    adminToken,
    setAdminToken,
  } = useStore();

  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    mode: 'env' | 'claimed' | 'unclaimed';
  }>({ loaded: false, configured: true, mode: 'env' });

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('pesanan');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'Semua' | StatusPesanan>('Semua');
  const [actionNotice, setActionNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Pelanggan directory (fetched with admin Bearer token)
  const [pelangganList, setPelangganList] = useState<
    Array<Pelanggan & { jumlah_pesanan: number; total_belanja: number }>
  >([]);

  // Menu form modal/panel
  const [menuFormOpen, setMenuFormOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<Menu | null>(null);
  const [menuNama, setMenuNama] = useState('');
  const [menuHarga, setMenuHarga] = useState('5000');
  const [menuStok, setMenuStok] = useState('20');
  const [menuKategori, setMenuKategori] = useState('1');
  const [menuDeskripsi, setMenuDeskripsi] = useState('');
  const [menuGambar, setMenuGambar] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);


  const notify = useCallback((type: 'ok' | 'err', text: string) => {
    setActionNotice({ type, text });
    window.setTimeout(() => {
      setActionNotice((cur) => (cur?.text === text ? null : cur));
    }, 4000);
  }, []);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        const status = await api.getAdminAuthStatus();
        if (active) {
          setAuthStatus({ loaded: true, ...status });
        }
        if (adminToken) {
          try {
            await api.verifyAdminToken(adminToken);
          } catch {
            if (active) setAdminToken(null);
          }
        }
      } catch {
        if (active) setAuthStatus({ loaded: true, configured: true, mode: 'env' });
      }
    };
    void initAuth();
    return () => {
      active = false;
    };
  }, [adminToken, setAdminToken]);

  const loadPelanggan = useCallback(async () => {
    if (!adminToken) return;
    try {
      const list = await api.getPelanggan(adminToken);
      setPelangganList(list);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal memuat data pelanggan.');
    }
  }, [adminToken, notify]);

  useEffect(() => {
    if (adminToken && activeTab === 'pelanggan') {
      void loadPelanggan();
    }
  }, [adminToken, activeTab, pesanan.length, loadPelanggan]);

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 6) {
      setAuthError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const { token } = await api.setupAdminPassword(passwordInput);
      setAdminToken(token);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal membuat akun admin.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const { token } = await api.loginAdmin(passwordInput);
      setAdminToken(token);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Kata sandi salah.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleOrderStatus = async (idPesanan: number, status: StatusPesanan) => {
    if (!adminToken) return;
    try {
      await api.updateOrderStatus(adminToken, idPesanan, status);
      await refreshAll();
      notify('ok', `Status Pesanan #${idPesanan} diubah menjadi ${status}.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  const openCreateMenu = () => {
    setEditingMenu(null);
    setMenuNama('');
    setMenuHarga('5000');
    setMenuStok('25');
    setMenuKategori(String(kategori[0]?.id_kategori || 1));
    setMenuDeskripsi('');
    setMenuGambar('');
    setMenuFormOpen(true);
  };

  const openEditMenu = (item: Menu) => {
    setEditingMenu(item);
    setMenuNama(item.nama_menu);
    setMenuHarga(String(item.harga));
    setMenuStok(String(item.stok));
    setMenuKategori(String(item.id_kategori));
    setMenuDeskripsi(item.deskripsi || '');
    setMenuGambar(item.gambar_url || '');
    setMenuFormOpen(true);
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('err', 'File harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      notify('err', 'Ukuran foto maksimal 10 MB.');
      return;
    }
    try {
      setMenuGambar(await compressImage(file));
    } catch {
      notify('err', 'Foto tidak dapat dibaca. Coba pilih file gambar lain.');
    }
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const payload = {
        nama_menu: menuNama.trim(),
        harga: Number(menuHarga),
        stok: Math.floor(Number(menuStok)),
        id_kategori: Number(menuKategori),
        deskripsi: menuDeskripsi.trim() || null,
        gambar_url: menuGambar,
      };
      if (editingMenu) {
        await api.updateMenu(adminToken, editingMenu.id_menu, payload);
        notify('ok', `Menu "${payload.nama_menu}" diperbarui.`);
      } else {
        await api.createMenu(adminToken, payload);
        notify('ok', `Menu baru "${payload.nama_menu}" ditambahkan.`);
      }
      setMenuFormOpen(false);
      await refreshAll();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal menyimpan menu.');
    }
  };

  const handleAdjustStock = async (item: Menu, delta: number) => {
    if (!adminToken) return;
    const nextStock = Math.max(0, item.stok + delta);
    try {
      await api.updateMenu(adminToken, item.id_menu, { stok: nextStock });
      await refreshAll();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal memperbarui stok.');
    }
  };

  const handleDeleteMenu = async (item: Menu) => {
    if (!adminToken) return;
    try {
      await api.deleteMenu(adminToken, item.id_menu);
      await refreshAll();
      notify('ok', `Menu "${item.nama_menu}" dihapus.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal menghapus menu.');
    }
  };

  const handleDeletePelanggan = async (p: Pelanggan) => {
    if (!adminToken) return;
    try {
      await api.deletePelanggan(adminToken, p.id_pelanggan);
      await loadPelanggan();
      await refreshAll();
      notify('ok', `Data pelanggan "${p.nama}" dihapus.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Gagal menghapus pelanggan.');
    }
  };

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'Semua') return pesanan;
    return pesanan.filter((o) => o.status === orderStatusFilter);
  }, [pesanan, orderStatusFilter]);

  const displayedMenu = useMemo(() => {
    if (!lowStockOnly) return menu;
    return menu.filter((m) => m.stok < 25).sort((a, b) => a.stok - b.stok);
  }, [menu, lowStockOnly]);

  // Auth Gate Screen
  if (!adminToken) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-stone-200 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-800 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-stone-900">
              {authStatus.loaded && authStatus.mode === 'unclaimed'
                ? 'Aktivasi Dashboard Admin'
                : 'Masuk Dashboard Admin'}
            </h1>
            <p className="text-sm text-stone-600">
              {authStatus.loaded && authStatus.mode === 'unclaimed'
                ? 'Buat kata sandi admin pertama kali untuk mengelola menu, stok, dan pesanan real-time Burjo Sumber Rejeki.'
                : 'Masukkan kata sandi pengelola Burjo Sumber Rejeki untuk mengakses kendali menu dan pesanan real-time.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          {authStatus.loaded && authStatus.mode === 'unclaimed' ? (
            <form onSubmit={handleSetupAdmin} className="space-y-4">
              <div>
                <label htmlFor="setup-pass" className="block text-xs font-medium text-stone-700 mb-1">
                  Kata Sandi Admin Baru
                </label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="setup-pass-confirm" className="block text-xs font-medium text-stone-700 mb-1">
                  Ulangi Kata Sandi
                </label>
                <input
                  id="setup-pass-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Ketik ulang kata sandi"
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {authSubmitting ? 'Menyimpan...' : 'Simpan & Buka Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginAdmin} className="space-y-4">
              <div>
                <label htmlFor="login-pass" className="block text-xs font-medium text-stone-700 mb-1">
                  Kata Sandi Admin
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-stone-900 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authSubmitting ? 'Memverifikasi...' : 'Masuk Dashboard'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Workspace Sidebar (256px equivalent) */}
        <aside className="lg:col-span-3 bg-white border border-stone-200 rounded-xl p-4 space-y-6">
          <div className="px-2 pt-1">
            <p className="text-xs font-medium text-stone-500">Panel Pengelola</p>
            <h1 className="font-display text-lg font-bold text-stone-900 mt-0.5">Admin Sumber Rejeki</h1>
          </div>

          <nav className="space-y-1" aria-label="Menu Dashboard Admin">
            {[
              { id: 'pesanan' as const, label: 'Pesanan Real-Time', icon: ClipboardList },
              { id: 'menu' as const, label: 'Kelola Menu & Stok', icon: UtensilsCrossed },
              { id: 'pelanggan' as const, label: 'Pelanggan & Pembayaran', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-stone-200 px-2 space-y-3">
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <Radio className={`w-3.5 h-3.5 shrink-0 ${realtimeConnected ? 'text-emerald-700' : 'text-stone-400'}`} />
              <span>
                {realtimeConnected
                  ? `Live (${realtimeSource === 'supabase' ? 'Supabase' : 'WebSocket'})`
                  : 'Menghubungkan...'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 space-y-6">
          {/* Top Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
            <div className="p-4">
              <p className="text-xs text-stone-500">Total Pendapatan</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-stone-900">
                {formatRupiah(analytics?.total_pendapatan || 0)}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-stone-500">Sedang Diproses</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-amber-700">
                {pesanan.filter((p) => p.status === 'Diproses').length} Pesanan
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-stone-500">Pesanan Selesai</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
                {pesanan.filter((p) => p.status === 'Selesai').length} Pesanan
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-stone-500">Menu Stok &lt; 25</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-stone-900">
                {menu.filter((m) => m.stok < 25).length} Item
              </p>
            </div>
          </div>

          {actionNotice && (
            <div
              className={`p-3.5 rounded-lg border text-sm ${
                actionNotice.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {actionNotice.text}
            </div>
          )}

          {/* TAB 1: PESANAN REAL-TIME */}
          {activeTab === 'pesanan' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-stone-900">Antrean &amp; Riwayat Pesanan</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['Semua', 'Diproses', 'Selesai', 'Dibatalkan'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setOrderStatusFilter(status)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                        orderStatusFilter === status
                          ? 'bg-stone-900 text-white'
                          : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-50 text-stone-600 border-b border-stone-200 text-xs">
                      <tr>
                        <th className="px-4 py-3 font-semibold">ID &amp; Tanggal</th>
                        <th className="px-4 py-3 font-semibold">Pelanggan</th>
                        <th className="px-4 py-3 font-semibold">Rincian Menu</th>
                        <th className="px-4 py-3 font-semibold text-right">Total</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredOrders.map((order) => (
                        <tr key={order.id_pesanan} className="hover:bg-stone-50/60 align-top">
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="font-mono tabular-nums font-bold text-stone-900">#{order.id_pesanan}</p>
                            <p className="text-xs font-mono tabular-nums text-stone-500">{order.tanggal_pesanan}</p>
                            <p className="text-xs text-stone-500 mt-0.5">{order.tipe_pesanan || 'Makan di Tempat'}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-stone-900 capitalize">{order.pelanggan.nama}</p>
                            <p className="text-xs font-mono tabular-nums text-stone-500">{order.pelanggan.no_hp}</p>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Bayar: {order.pembayaran?.metode_pembayaran || 'Tunai'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <ul className="space-y-1 text-xs">
                              {order.detail_pesanan.map((d) => (
                                <li key={d.id_detail} className="text-stone-700">
                                  <span className="font-mono tabular-nums font-semibold">{d.jumlah}x</span>{' '}
                                  {d.nama_menu || `Menu #${d.id_menu}`}
                                </li>
                              ))}
                            </ul>
                            {order.catatan && (
                              <p className="text-xs text-stone-500 mt-1">Catatan: {order.catatan}</p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-stone-900 whitespace-nowrap">
                            {formatRupiah(order.total_harga)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${
                                order.status === 'Selesai'
                                  ? 'text-emerald-700'
                                  : order.status === 'Dibatalkan'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {order.status !== 'Selesai' && (
                                <button
                                  type="button"
                                  onClick={() => handleOrderStatus(order.id_pesanan, 'Selesai')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Selesai</span>
                                </button>
                              )}
                              {order.status !== 'Diproses' && (
                                <button
                                  type="button"
                                  onClick={() => handleOrderStatus(order.id_pesanan, 'Diproses')}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-stone-700 border border-stone-300 rounded-md hover:bg-stone-100 cursor-pointer"
                                >
                                  Proses
                                </button>
                              )}
                              {order.status !== 'Dibatalkan' && (
                                <button
                                  type="button"
                                  onClick={() => handleOrderStatus(order.id_pesanan, 'Dibatalkan')}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                                >
                                  Batalkan
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: KELOLA MENU & STOK */}
          {activeTab === 'menu' && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-stone-900">Kelola Menu &amp; Stok</h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Perubahan harga atau stok langsung tampil di halaman pemesanan pelanggan.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLowStockOnly((v) => !v)}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                      lowStockOnly
                        ? 'bg-amber-700 text-white border-amber-700'
                        : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    Stok &lt; 25 ({menu.filter((m) => m.stok < 25).length})
                  </button>
                  <button
                    type="button"
                    onClick={openCreateMenu}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Menu</span>
                  </button>
                </div>
              </div>

              {menuFormOpen && (
                <form
                  onSubmit={handleSaveMenu}
                  className="bg-white border border-stone-300 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-stone-900">
                      {editingMenu ? `Edit Menu #${editingMenu.id_menu}` : 'Tambah Menu Baru'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setMenuFormOpen(false)}
                      className="p-1 text-stone-400 hover:text-stone-900 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="m-nama" className="block text-xs font-medium text-stone-700 mb-1">
                        Nama Menu
                      </label>
                      <input
                        id="m-nama"
                        type="text"
                        required
                        value={menuNama}
                        onChange={(e) => setMenuNama(e.target.value)}
                        placeholder="Contoh: Indomie Nyemek"
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-harga" className="block text-xs font-medium text-stone-700 mb-1">
                        Harga (Rp)
                      </label>
                      <input
                        id="m-harga"
                        type="number"
                        min={0}
                        required
                        value={menuHarga}
                        onChange={(e) => setMenuHarga(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-stok" className="block text-xs font-medium text-stone-700 mb-1">
                        Stok Porsi
                      </label>
                      <input
                        id="m-stok"
                        type="number"
                        min={0}
                        required
                        value={menuStok}
                        onChange={(e) => setMenuStok(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="m-kat" className="block text-xs font-medium text-stone-700 mb-1">
                        Kategori
                      </label>
                      <select
                        id="m-kat"
                        value={menuKategori}
                        onChange={(e) => setMenuKategori(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white"
                      >
                        {kategori.map((k) => (
                          <option key={k.id_kategori} value={k.id_kategori}>
                            {k.nama_kategori}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="m-img" className="block text-xs font-medium text-stone-700 mb-1">
                        Foto Sajian
                      </label>
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveMenuImageSrc({ gambar_url: menuGambar, id_kategori: Number(menuKategori) })}
                          alt="Pratinjau foto sajian"
                          className="w-14 h-14 rounded-lg object-cover border border-stone-200 bg-stone-100 shrink-0"
                        />
                        <div className="flex flex-col gap-1.5 min-w-0">
                          <label
                            htmlFor="m-img"
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg bg-white hover:bg-stone-50 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{menuGambar ? 'Ganti Foto' : 'Pilih Foto'}</span>
                          </label>
                          <input
                            id="m-img"
                            type="file"
                            accept="image/*"
                            onChange={handleImageFile}
                            className="sr-only"
                          />
                          {menuGambar && (
                            <button
                              type="button"
                              onClick={() => setMenuGambar('')}
                              className="text-xs text-red-600 hover:underline text-left cursor-pointer"
                            >
                              Hapus foto
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">
                        JPG, PNG, atau WebP. Jika kosong, dipakai foto bawaan kategori.
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="m-desc" className="block text-xs font-medium text-stone-700 mb-1">
                        Deskripsi Singkat
                      </label>
                      <input
                        id="m-desc"
                        type="text"
                        value={menuDeskripsi}
                        onChange={(e) => setMenuDeskripsi(e.target.value)}
                        placeholder="Deskripsi menu untuk pelanggan"
                        className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setMenuFormOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
                    >
                      {editingMenu ? 'Simpan Perubahan' : 'Tambahkan Menu'}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-stone-50 text-stone-600 border-b border-stone-200 text-xs">
                      <tr>
                        <th className="px-4 py-3 font-semibold">ID</th>
                        <th className="px-4 py-3 font-semibold">Nama Menu</th>
                        <th className="px-4 py-3 font-semibold">Kategori</th>
                        <th className="px-4 py-3 font-semibold text-right">Harga</th>
                        <th className="px-4 py-3 font-semibold text-center">Stok</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {displayedMenu.map((item) => (
                        <tr key={item.id_menu} className="hover:bg-stone-50/60">
                          <td className="px-4 py-3 font-mono tabular-nums text-stone-500">#{item.id_menu}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-stone-900">{item.nama_menu}</p>
                            {item.deskripsi && (
                              <p className="text-xs text-stone-500 truncate max-w-xs">{item.deskripsi}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-stone-600">{item.nama_kategori || '-'}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-stone-900">
                            {formatRupiah(item.harga)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(item, -1)}
                                disabled={item.stok <= 0}
                                aria-label={`Kurangi stok ${item.nama_menu}`}
                                className="w-7 h-7 rounded border border-stone-200 flex items-center justify-center hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span
                                className={`w-9 text-center font-mono tabular-nums font-bold text-xs ${
                                  item.stok === 0
                                    ? 'text-red-700'
                                    : item.stok < 25
                                    ? 'text-amber-700'
                                    : 'text-stone-900'
                                }`}
                              >
                                {item.stok}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAdjustStock(item, 1)}
                                aria-label={`Tambah stok ${item.nama_menu}`}
                                className="w-7 h-7 rounded border border-stone-200 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditMenu(item)}
                                aria-label={`Edit ${item.nama_menu}`}
                                className="p-1.5 text-stone-600 hover:text-stone-900 border border-stone-200 rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMenu(item)}
                                aria-label={`Hapus ${item.nama_menu}`}
                                className="p-1.5 text-red-600 hover:bg-red-50 border border-stone-200 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: PELANGGAN & PEMBAYARAN */}
          {activeTab === 'pelanggan' && (
            <section className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900">Data Pelanggan &amp; Pembayaran</h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Pelanggan yang memiliki relasi pesanan dilindungi oleh Foreign Key sehingga tidak dapat dihapus sembarangan.
                </p>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-stone-200 bg-stone-50">
                  <h3 className="text-xs font-semibold text-stone-700">Tabel Pelanggan (SIM1)</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-stone-200 text-xs text-stone-600">
                      <tr>
                        <th className="px-4 py-3 font-semibold">ID</th>
                        <th className="px-4 py-3 font-semibold">Nama</th>
                        <th className="px-4 py-3 font-semibold">No. HP</th>
                        <th className="px-4 py-3 font-semibold text-right">Jumlah Pesanan</th>
                        <th className="px-4 py-3 font-semibold text-right">Total Belanja</th>
                        <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {pelangganList.map((p) => (
                        <tr key={p.id_pelanggan} className="hover:bg-stone-50/60">
                          <td className="px-4 py-3 font-mono tabular-nums text-stone-500">#{p.id_pelanggan}</td>
                          <td className="px-4 py-3 font-semibold text-stone-900 capitalize">{p.nama}</td>
                          <td className="px-4 py-3 font-mono tabular-nums text-stone-600">{p.no_hp}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-stone-700">
                            {p.jumlah_pesanan}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-stone-900">
                            {formatRupiah(p.total_belanja)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeletePelanggan(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-stone-900">Rekap Pembayaran (GROUP BY metode_pembayaran)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {(analytics?.pembayaran_rekap || []).map((row) => (
                    <div key={row.metode_pembayaran} className="p-4 rounded-lg border border-stone-200 bg-stone-50">
                      <p className="text-xs text-stone-500">{row.metode_pembayaran}</p>
                      <p className="mt-1 text-lg font-bold font-mono tabular-nums text-stone-900">
                        {formatRupiah(row.total_pembayaran)}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">{row.jumlah_transaksi} transaksi valid</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
