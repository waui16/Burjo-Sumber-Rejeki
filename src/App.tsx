import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminPage } from './pages/AdminPage';
import { BerandaPage } from './pages/BerandaPage';
import { MenuPage } from './pages/MenuPage';
import { PesananPage } from './pages/PesananPage';
import { StrategiErdPage } from './pages/StrategiErdPage';

function PageRouter() {
  const { page, error, refreshAll } = useStore();

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <Navbar />

      {error && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-700">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="px-3 py-1 text-xs font-semibold bg-white border border-red-200 rounded-md hover:bg-red-100 cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {page === 'beranda' && <BerandaPage />}
        {page === 'menu' && <MenuPage />}
        {page === 'pesanan' && <PesananPage />}
        {page === 'tentang' && <StrategiErdPage />}
        {page === 'admin' && <AdminPage />}
      </div>

      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <PageRouter />
    </StoreProvider>
  );
}
