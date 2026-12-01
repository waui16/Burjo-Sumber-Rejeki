import { Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MenuImage } from '../components/MenuImage';
import { useStore } from '../context/StoreContext';
import { formatRupiah } from '../lib/api';

export function MenuPage() {
  const {
    kategori,
    menu,
    loading,
    selectedKategoriId,
    setSelectedKategoriId,
    cart,
    cartCount,
    cartTotal,
    setCartOpen,
    addToCart,
    updateCartQty,
  } = useStore();

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'stock-desc'>('default');

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = menu.filter((item) => {
      if (selectedKategoriId !== null && item.id_kategori !== selectedKategoriId) return false;
      if (q && !item.nama_menu.toLowerCase().includes(q) && !(item.deskripsi || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.harga - b.harga);
    }
    if (sortBy === 'stock-desc') {
      return [...list].sort((a, b) => b.stok - a.stok);
    }
    return list;
  }, [menu, selectedKategoriId, search, sortBy]);

  const getCartQty = (idMenu: number) => cart.find((c) => c.menu.id_menu === idMenu)?.jumlah || 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">Daftar Menu &amp; Pemesanan</h1>
          <p className="text-sm text-stone-600 mt-1">
            Pilih menu dan jumlah porsi. Stok diperbarui otomatis saat pesanan masuk ke dapur.
          </p>
        </div>

        {cartCount > 0 && (
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-3 px-4 py-2.5 bg-emerald-700 text-white rounded-lg text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer self-start md:self-auto"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{cartCount} Item</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatRupiah(cartTotal)}</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Interactive Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter kategori menu">
          <button
            type="button"
            onClick={() => setSelectedKategoriId(null)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              selectedKategoriId === null
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-600 hover:text-stone-900'
            }`}
          >
            Semua ({menu.length})
          </button>
          {kategori.map((kat) => {
            const count = menu.filter((m) => m.id_kategori === kat.id_kategori).length;
            const active = selectedKategoriId === kat.id_kategori;
            return (
              <button
                key={kat.id_kategori}
                type="button"
                onClick={() => setSelectedKategoriId(kat.id_kategori)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                }`}
              >
                {kat.nama_kategori} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Indomie, Bubur, Es Teh..."
              aria-label="Cari menu"
              className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'price-asc' | 'stock-desc')}
            aria-label="Urutkan menu"
            className="px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          >
            <option value="default">Urutan Default</option>
            <option value="price-asc">Harga Termurah</option>
            <option value="stock-desc">Stok Terbanyak</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="bg-white border border-stone-200 rounded-xl h-80 animate-pulse" />
          ))}
        </div>
      ) : filteredMenu.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-stone-900">Menu tidak ditemukan</p>
          <p className="text-sm text-stone-500">Coba kata kunci lain atau pilih kategori Semua.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedKategoriId(null);
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-stone-900 rounded-lg cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMenu.map((item) => {
            const qty = getCartQty(item.id_menu);
            const outOfStock = item.stok <= 0;
            const lowStock = item.stok > 0 && item.stok < 25;

            return (
              <article
                key={item.id_menu}
                className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                  <MenuImage item={item} />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-stone-500 font-medium">{item.nama_kategori || 'Menu'}</span>
                      <span
                        className={`font-mono tabular-nums ${
                          outOfStock
                            ? 'text-red-600 font-semibold'
                            : lowStock
                            ? 'text-amber-700 font-medium'
                            : 'text-stone-500'
                        }`}
                      >
                        {outOfStock ? 'Stok Habis' : `Stok ${item.stok}`}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-stone-900">{item.nama_menu}</h2>
                    {item.deskripsi && (
                      <p className="mt-1 text-sm text-stone-600 line-clamp-2">{item.deskripsi}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                    <span className="text-base font-bold font-mono tabular-nums text-stone-900">
                      {formatRupiah(item.harga)}
                    </span>

                    {qty > 0 ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id_menu, qty - 1)}
                          aria-label={`Kurangi ${item.nama_menu}`}
                          className="w-8 h-8 rounded-lg border border-stone-300 flex items-center justify-center text-stone-800 hover:bg-stone-100 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-mono tabular-nums font-semibold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id_menu, qty + 1)}
                          disabled={qty >= item.stok}
                          aria-label={`Tambah ${item.nama_menu}`}
                          className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(item, 1)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-emerald-700 disabled:bg-stone-300 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{outOfStock ? 'Habis' : 'Tambah'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
