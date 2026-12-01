import { ArrowRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { MenuImage } from '../components/MenuImage';
import { useStore } from '../context/StoreContext';
import { formatRupiah } from '../lib/api';

export function BerandaPage() {
  const { menu, kategori, pesanan, analytics, navigate, addToCart, setCartOpen } = useStore();
  const [heroImgError, setHeroImgError] = useState(false);

  const featuredMenu = menu.slice(0, 6);
  const activeOrdersCount = pesanan.filter((p) => p.status === 'Diproses').length;
  const minPrice = menu.length > 0 ? Math.min(...menu.map((m) => m.harga)) : 2000;
  const maxPrice = menu.length > 0 ? Math.max(...menu.map((m) => m.harga)) : 7000;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-16">
      {/* Split-Screen Storefront Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-stone-200 rounded-xl p-8 sm:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wide text-emerald-700">
              Warmindo &amp; Burjo Pilihan · Semarang
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-stone-900 leading-[1.1] text-balance">
              Sajian Warmindo Hangat, Harga Terjangkau Setiap Hari
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-xl">
              Nikmati Bubur Kacang Ijo, Ketan Hitam, Indomie Goreng &amp; Kuah, hingga Gorengan hangat
              di Burjo Sumber Rejeki. Pesan langsung dari meja atau bawa pulang dengan pencatatan
              pesanan dan stok yang terhubung secara real-time.
            </p>
          </div>

          <div className="pt-8 mt-8 border-t border-stone-100 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <span>Pesan Menu Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('pesanan')}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-stone-800 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors cursor-pointer"
            >
              <span>Lacak Status Pesanan</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[280px] sm:min-h-[380px] rounded-xl overflow-hidden border border-stone-200 bg-stone-900">
          {heroImgError ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-stone-300">
              <p className="font-display text-2xl font-bold text-white">Burjo Sumber Rejeki</p>
              <p className="text-sm text-stone-400 mt-2">Bubur Kacang Ijo · Ketan Hitam · Warmindo</p>
            </div>
          ) : (
            <img
              src="/src/assets/images/hero_burjo_counter_1796131195008.jpg"
              alt="Suasana konter sajian hangat Burjo Sumber Rejeki dengan Bubur Kacang Ijo dan Indomie Goreng"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          )}
        </div>
      </section>

      {/* Full-Width 4-Column Operational Strip (Below Hero Split) */}
      <section
        aria-label="Ringkasan layanan Burjo Sumber Rejeki"
        className="grid grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-stone-200"
      >
        <div className="p-6">
          <p className="text-xs text-stone-500">Varian Menu Aktif</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-stone-900">
            {menu.length} Menu
          </p>
          <p className="mt-1 text-xs text-stone-500">{kategori.length} kategori terstruktur</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-stone-500">Strategi Harga Terjangkau</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-stone-900">
            {formatRupiah(minPrice)} – {formatRupiah(maxPrice)}
          </p>
          <p className="mt-1 text-xs text-stone-500">Low-cost leadership (SIM2)</p>
        </div>
        <div className="p-6">
          <p className="text-xs text-stone-500">Antrean Dapur Aktif</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-stone-900">
            {activeOrdersCount} Diproses
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Total {analytics?.total_pesanan ?? pesanan.length} transaksi tercatat
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-stone-500">Kanal Pemesanan</p>
          <p className="mt-1.5 text-lg font-semibold text-stone-900">Langsung &amp; Online</p>
          <p className="mt-1 text-xs text-stone-500">GoFood · GrabFood · ShopeeFood</p>
        </div>
      </section>

      {/* Featured Menu Collection (3-column uniform grid) */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              Menu Favorit Pelanggan
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              Stok dan harga tersinkronisasi langsung dengan dapur Burjo Sumber Rejeki.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua Menu</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredMenu.map((item) => {
            const outOfStock = item.stok <= 0;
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
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span>{item.nama_kategori || 'Menu'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {outOfStock ? 'Stok Habis' : `Tersedia ${item.stok}`}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-stone-900">{item.nama_menu}</h3>
                    {item.deskripsi && (
                      <p className="mt-1 text-sm text-stone-600 line-clamp-2">{item.deskripsi}</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                    <span className="text-base font-bold font-mono tabular-nums text-stone-900">
                      {formatRupiah(item.harga)}
                    </span>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => {
                        addToCart(item, 1);
                        setCartOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-emerald-700 disabled:bg-stone-300 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{outOfStock ? 'Habis' : 'Pesan'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Connected Workflows Section (Connecting SIM1/SIM2 & Admin) */}
      <section className="bg-white border border-stone-200 rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-3">
          <p className="text-xs font-medium text-emerald-700">Transformasi Proses Bisnis (SIM1 &amp; SIM2)</p>
          <h2 className="font-display text-2xl font-bold text-stone-900 text-balance">
            Dari Pencatatan Ingatan ke Sistem Informasi Terintegrasi
          </h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            Mengatasi kendala pencatatan manual saat jam ramai, seluruh data kategori, menu,
            pelanggan, pesanan, detail pesanan, dan pembayaran kini terhubung dalam 6 entitas relasional
            dan dapat dikelola secara real-time oleh admin.
          </p>
        </div>
        <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('tentang')}
            className="px-4 py-2.5 text-sm font-semibold text-stone-800 border border-stone-300 rounded-lg hover:bg-stone-50 cursor-pointer"
          >
            Pelajari Strategi &amp; ERD
          </button>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer"
          >
            Buka Dashboard Admin
          </button>
        </div>
      </section>
    </main>
  );
}
