import { CheckCircle2, Clock, Radio, Search, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatRupiah } from '../lib/api';
import type { StatusPesanan } from '../types';

function StatusLabel({ status }: { status: StatusPesanan }) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="w-4 h-4" />
        <span>Selesai</span>
      </span>
    );
  }
  if (status === 'Dibatalkan') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <XCircle className="w-4 h-4" />
        <span>Dibatalkan</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
      <Clock className="w-4 h-4" />
      <span>Diproses</span>
    </span>
  );
}

export function PesananPage() {
  const { pesanan, lastOrderId, realtimeConnected, realtimeSource, navigate } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StatusPesanan>('Semua');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    return pesanan.filter((order) => {
      if (statusFilter !== 'Semua' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(order.id_pesanan) === q ||
        order.pelanggan.nama.toLowerCase().includes(q) ||
        order.pelanggan.no_hp.toLowerCase().includes(q)
      );
    });
  }, [pesanan, searchQuery, statusFilter]);

  const highlightedOrder = useMemo(
    () => (lastOrderId ? pesanan.find((p) => p.id_pesanan === lastOrderId) : null),
    [pesanan, lastOrderId]
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">Lacak Pesanan Real-Time</h1>
          <p className="text-sm text-stone-600 mt-1">
            Status pesanan diperbarui secara otomatis saat dapur Burjo Sumber Rejeki menyelesaikan hidangan Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
          <Radio className={`w-4 h-4 ${realtimeConnected ? 'text-emerald-700' : 'text-stone-400'}`} />
          <span>
            {realtimeConnected
              ? `Sinkronisasi Real-Time Aktif (${realtimeSource === 'supabase' ? 'Supabase' : 'Live Socket'})`
              : 'Menghubungkan pembaruan langsung...'}
          </span>
        </div>
      </div>

      {/* Confirmation Banner if user just placed an order */}
      {highlightedOrder && (
        <section className="bg-white border border-stone-300 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-700">Pesanan Baru Berhasil Dicatat</p>
              <h2 className="font-display text-xl font-bold text-stone-900 mt-0.5">
                Pesanan #{highlightedOrder.id_pesanan} · {highlightedOrder.pelanggan.nama}
              </h2>
            </div>
            <StatusLabel status={highlightedOrder.status} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-stone-100 text-sm">
            <div>
              <p className="text-xs text-stone-500">Layanan &amp; Tanggal</p>
              <p className="font-medium text-stone-900 mt-0.5">
                {highlightedOrder.tipe_pesanan || 'Makan di Tempat'} · {highlightedOrder.tanggal_pesanan}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Metode Pembayaran</p>
              <p className="font-medium text-stone-900 mt-0.5">
                {highlightedOrder.pembayaran?.metode_pembayaran || 'Tunai'}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Total Pembayaran</p>
              <p className="font-bold font-mono tabular-nums text-stone-900 mt-0.5">
                {formatRupiah(highlightedOrder.total_harga)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Search & Status Filter */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter status pesanan">
          {(['Semua', 'Diproses', 'Selesai', 'Dibatalkan'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                statusFilter === status
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:text-stone-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID pesanan (#3), nama, atau no HP..."
            aria-label="Cari pesanan"
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          />
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-stone-900">Belum ada pesanan yang cocok</p>
          <p className="text-sm text-stone-500">Silakan periksa pencarian Anda atau buat pesanan baru dari halaman Menu.</p>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg cursor-pointer"
          >
            Buat Pesanan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((order) => (
            <article
              key={order.id_pesanan}
              className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span className="font-mono tabular-nums font-semibold text-stone-800">
                        Pesanan #{order.id_pesanan}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.tanggal_pesanan}</span>
                      {order.tipe_pesanan && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{order.tipe_pesanan}</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-base font-bold text-stone-900 capitalize">
                      {order.pelanggan.nama}
                    </h2>
                    <p className="text-xs font-mono tabular-nums text-stone-500">{order.pelanggan.no_hp}</p>
                  </div>

                  <StatusLabel status={order.status} />
                </div>

                {/* Itemized detail_pesanan */}
                <div className="border-t border-stone-100 pt-3">
                  <ul className="space-y-1.5 text-sm">
                    {order.detail_pesanan.map((det) => (
                      <li key={det.id_detail} className="flex items-center justify-between gap-3">
                        <span className="text-stone-700">
                          <span className="font-mono tabular-nums font-medium text-stone-900">{det.jumlah}x</span>{' '}
                          {det.nama_menu || `Menu #${det.id_menu}`}
                        </span>
                        <span className="font-mono tabular-nums text-stone-700">
                          {formatRupiah(det.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {order.catatan && (
                    <p className="mt-2.5 text-xs text-stone-500">Catatan: {order.catatan}</p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 flex items-center justify-between text-sm">
                <span className="text-xs text-stone-500">
                  Pembayaran: <strong className="text-stone-800">{order.pembayaran?.metode_pembayaran || 'Tunai'}</strong>
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-stone-900">
                  {formatRupiah(order.total_harga)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
