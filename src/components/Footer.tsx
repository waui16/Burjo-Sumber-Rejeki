import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate } = useStore();

  return (
    <footer className="border-t border-stone-200 bg-white mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-bold text-stone-900">Burjo Sumber Rejeki</p>
            <p className="text-sm text-stone-500 mt-1">
              Warmindo &amp; Burjo · Makan di Tempat · Bawa Pulang · GoFood · GrabFood · ShopeeFood
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-6 text-sm text-stone-600" aria-label="Tautan footer">
            <button type="button" onClick={() => navigate('beranda')} className="hover:text-stone-900 cursor-pointer">
              Beranda
            </button>
            <button type="button" onClick={() => navigate('menu')} className="hover:text-stone-900 cursor-pointer">
              Menu &amp; Pesan
            </button>
            <button type="button" onClick={() => navigate('pesanan')} className="hover:text-stone-900 cursor-pointer">
              Lacak Pesanan
            </button>
            <button type="button" onClick={() => navigate('tentang')} className="hover:text-stone-900 cursor-pointer">
              Strategi &amp; ERD
            </button>
            <button type="button" onClick={() => navigate('admin')} className="hover:text-stone-900 cursor-pointer">
              Dashboard Admin
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-500">
          <p>Sistem Informasi Pemesanan Makanan &amp; Minuman · Wahyu Agung Udin Irfana (25080960072)</p>
          <p>UIN Walisongo Semarang · Terintegrasi Supabase &amp; Vercel</p>
        </div>
      </div>
    </footer>
  );
}
