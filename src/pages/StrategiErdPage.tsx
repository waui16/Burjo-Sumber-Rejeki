import { ArrowRight, Check, Copy, Database, Download } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { api, formatRupiah } from '../lib/api';

const PORTER_FORCES = [
  {
    no: 1,
    faktor: 'Traditional Competitors',
    kondisi: 'Bersaing dengan warung makan, angkringan, dan burjo lain.',
    ancaman: 'Tinggi',
    dampak: 'Pelanggan memiliki banyak pilihan tempat makan.',
  },
  {
    no: 2,
    faktor: 'New Market Entrants',
    kondisi: 'Munculnya usaha kuliner baru yang menawarkan produk serupa.',
    ancaman: 'Sedang',
    dampak: 'Persaingan usaha semakin bertambah.',
  },
  {
    no: 3,
    faktor: 'Substitute Products and Services',
    kondisi: 'Pelanggan dapat memilih warung nasi, pedagang kaki lima, atau pesan makanan online.',
    ancaman: 'Tinggi',
    dampak: 'Pelanggan dapat beralih ke pilihan makanan lain.',
  },
  {
    no: 4,
    faktor: 'Customers',
    kondisi: 'Pelanggan bebas memilih tempat makan berdasarkan harga, rasa, dan pelayanan.',
    ancaman: 'Tinggi',
    dampak: 'Penjual perlu menjaga kepuasan agar pelanggan tetap datang.',
  },
  {
    no: 5,
    faktor: 'Suppliers',
    kondisi: 'Harga dan ketersediaan bahan baku bergantung pada pemasok.',
    ancaman: 'Sedang',
    dampak: 'Biaya operasional dapat meningkat jika harga bahan baku naik.',
  },
];

const GENERIC_STRATEGIES = [
  {
    no: 1,
    strategi: 'Low-cost leadership',
    status: 'YA (Utama)',
    alasan: 'Menjaga harga makanan tetap terjangkau dengan mengatur biaya operasional dan penggunaan bahan baku.',
  },
  {
    no: 2,
    strategi: 'Product differentiation',
    status: 'TIDAK',
    alasan: 'Belum menjadi strategi utama karena usaha lebih mengutamakan menu yang terjangkau dan pelayanan sederhana.',
  },
  {
    no: 3,
    strategi: 'Focus on market niche',
    status: 'TIDAK',
    alasan: 'Burjo Sumber Rejeki melayani pelanggan secara umum, bukan hanya segmen tertentu.',
  },
  {
    no: 4,
    strategi: 'Strengthen customer and supplier intimacy',
    status: 'YA (Pendukung)',
    alasan: 'Menjaga hubungan baik dengan pelanggan dan pemasok agar pelanggan tetap nyaman dan kebutuhan bahan baku terjaga.',
  },
];

const ENTITAS_ERD = [
  { entitas: 'pelanggan', atribut: 'id_pelanggan, nama, no_hp', pk: 'id_pelanggan', fk: '-' },
  { entitas: 'kategori', atribut: 'id_kategori, nama_kategori', pk: 'id_kategori', fk: '-' },
  { entitas: 'menu', atribut: 'id_menu, id_kategori, nama_menu, harga, stok', pk: 'id_menu', fk: 'id_kategori' },
  { entitas: 'pesanan', atribut: 'id_pesanan, id_pelanggan, tanggal_pesanan, total_harga, status', pk: 'id_pesanan', fk: 'id_pelanggan' },
  { entitas: 'detail_pesanan', atribut: 'id_detail, id_pesanan, id_menu, jumlah, harga_satuan, subtotal', pk: 'id_detail', fk: 'id_pesanan, id_menu' },
  { entitas: 'pembayaran', atribut: 'id_pembayaran, id_pesanan, tanggal_pembayaran, jumlah_bayar, metode_pembayaran', pk: 'id_pembayaran', fk: 'id_pesanan (1:1)' },
];

export function StrategiErdPage() {
  const { analytics, navigate } = useStore();
  const [erdImgError, setErdImgError] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleCopySql = async () => {
    try {
      const sql = await api.getSchemaSql();
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadSql = async () => {
    try {
      const sql = await api.getSchemaSql();
      const blob = new Blob([sql], { type: 'text/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'burjo-sumber-rejeki-supabase.sql';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-emerald-700">Dokumentasi SIM1 &amp; SIM2 · UIN Walisongo Semarang</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mt-1 text-balance">
            Strategi Kompetitif &amp; Arsitektur Basis Data Burjo Sumber Rejeki
          </h1>
          <p className="text-sm text-stone-600 mt-2 leading-relaxed">
            Seluruh analisis bisnis, perancangan ERD 6 entitas dan 5 relasi, hingga kueri rekapitulasi SQL
            di bawah ini terhubung langsung dengan sistem pemesanan dan dashboard admin yang aktif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/api/download-zip"
            download="burjo-sumber-rejeki.zip"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-stone-800 border border-stone-300 bg-white rounded-lg hover:bg-stone-50"
          >
            <Download className="w-4 h-4" />
            <span>Unduh ZIP</span>
          </a>
          <button
            type="button"
            onClick={() => navigate('menu')}
            className="px-4 py-2 text-sm font-semibold text-stone-800 border border-stone-300 bg-white rounded-lg hover:bg-stone-50 cursor-pointer"
          >
            Coba Pemesanan
          </button>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
          >
            <span>Buka Admin</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Section 1: ERD Diagram & 6 Entities */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900">01. Perancangan ERD (6 Entitas &amp; 5 Relasi)</h2>
            <p className="text-sm text-stone-600 mt-1">
              Relasi banyak-ke-banyak antara <span className="font-mono text-stone-800">pesanan</span> dan{' '}
              <span className="font-mono text-stone-800">menu</span> dinormalisasi melalui{' '}
              <span className="font-mono text-stone-800">detail_pesanan</span>.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'SQL Tersalin' : 'Salin SQL Supabase'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSql}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-stone-900 rounded-lg hover:bg-stone-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh schema.sql</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between">
            {erdImgError ? (
              <div className="p-8 text-center text-sm text-stone-500">
                Diagram ERD (6 entitas: pelanggan, pesanan, detail_pesanan, menu, kategori, pembayaran)
              </div>
            ) : (
              <img
                src="/assets/aistudio/image_9256aea1.png"
                alt="Diagram Entity Relationship Diagram (ERD) Warmindo Burjo Sumber Rejeki"
                referrerPolicy="no-referrer"
                onError={() => setErdImgError(true)}
                className="w-full h-auto rounded-lg border border-stone-100 object-contain bg-white"
              />
            )}
            <p className="text-xs text-stone-500 mt-3">
              Diagram ERD asli (SIM1): pelanggan (1:N) pesanan, kategori (1:N) menu, pesanan (1:N) detail_pesanan, menu (1:N) detail_pesanan, dan pesanan (1:1) pembayaran.
            </p>
          </div>

          <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Struktur Tabel &amp; Kunci Relasional</h3>
              <span className="text-xs font-mono text-stone-500">PostgreSQL / Supabase</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Entitas</th>
                    <th className="px-4 py-3 font-semibold">Atribut</th>
                    <th className="px-4 py-3 font-semibold">Primary Key</th>
                    <th className="px-4 py-3 font-semibold">Foreign Key</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {ENTITAS_ERD.map((row) => (
                    <tr key={row.entitas} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-stone-900">{row.entitas}</td>
                      <td className="px-4 py-3 font-mono text-stone-600">{row.atribut}</td>
                      <td className="px-4 py-3 font-mono text-emerald-700">{row.pk}</td>
                      <td className="px-4 py-3 font-mono text-stone-600">{row.fk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Live SQL Query Output from Database (SIM1) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            02. Hasil Pengujian Query Live (GROUP BY &amp; WHERE)
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Angka di bawah dihitung langsung dari data transaksi saat ini di backend ({analytics?.database_provider === 'supabase' ? 'Supabase PostgreSQL' : 'Server Data Store'}).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* GROUP BY status */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Jumlah Pesanan per Status</h3>
              <Database className="w-4 h-4 text-stone-400" />
            </div>
            <p className="text-xs font-mono text-stone-500">SELECT status, COUNT(*) FROM pesanan GROUP BY status</p>
            <div className="border-t border-stone-100 pt-3 space-y-2">
              {(analytics?.status_rekap || []).map((row) => (
                <div key={row.status} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700 font-medium">{row.status}</span>
                  <span className="font-mono tabular-nums font-bold text-stone-900">{row.jumlah_pesanan}</span>
                </div>
              ))}
            </div>
          </div>

          {/* GROUP BY metode_pembayaran */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Penjualan per Metode Bayar</h3>
              <Database className="w-4 h-4 text-stone-400" />
            </div>
            <p className="text-xs font-mono text-stone-500">SELECT metode_pembayaran, SUM(jumlah_bayar) FROM pembayaran GROUP BY metode_pembayaran</p>
            <div className="border-t border-stone-100 pt-3 space-y-2">
              {(analytics?.pembayaran_rekap || []).map((row) => (
                <div key={row.metode_pembayaran} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700 font-medium">
                    {row.metode_pembayaran} ({row.jumlah_transaksi}x)
                  </span>
                  <span className="font-mono tabular-nums font-bold text-stone-900">
                    {formatRupiah(row.total_pembayaran)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* WHERE stok < 25 */}
          <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900">Menu dengan Stok &lt; 25</h3>
              <Database className="w-4 h-4 text-stone-400" />
            </div>
            <p className="text-xs font-mono text-stone-500">SELECT nama_menu, harga, stok FROM menu WHERE stok &lt; 25 ORDER BY stok</p>
            <div className="border-t border-stone-100 pt-3 space-y-2">
              {(analytics?.stok_menipis || []).length === 0 ? (
                <p className="text-xs text-stone-500">Semua stok menu berada di atas 25 porsi.</p>
              ) : (
                (analytics?.stok_menipis || []).map((m) => (
                  <div key={m.id_menu} className="flex items-center justify-between text-sm">
                    <span className="text-stone-700 font-medium">{m.nama_menu}</span>
                    <span className="font-mono tabular-nums text-amber-700 font-semibold">Stok {m.stok}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Porter's Five Forces (SIM2) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            03. Analisis Lima Kekuatan Kompetitif Porter (SIM2)
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Pemetaan tekanan persaingan eksternal yang melatarbelakangi digitalisasi pencatatan di Burjo Sumber Rejeki.
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-stone-700 border-b border-stone-200 text-xs">
                <tr>
                  <th className="px-5 py-3.5 font-semibold w-12">No.</th>
                  <th className="px-5 py-3.5 font-semibold">Faktor Porter</th>
                  <th className="px-5 py-3.5 font-semibold">Kondisi Persaingan</th>
                  <th className="px-5 py-3.5 font-semibold">Ancaman</th>
                  <th className="px-5 py-3.5 font-semibold">Dampak terhadap Bisnis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {PORTER_FORCES.map((row) => (
                  <tr key={row.no} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5 font-mono tabular-nums text-stone-500">{row.no}</td>
                    <td className="px-5 py-3.5 font-semibold text-stone-900">{row.faktor}</td>
                    <td className="px-5 py-3.5 text-stone-600">{row.kondisi}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          row.ancaman === 'Tinggi' ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {row.ancaman}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-stone-600">{row.dampak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 4: Four Generic Strategies (SIM2) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            04. Pemilihan Four Generic Strategies (SIM2)
          </h2>
          <p className="text-sm text-stone-600 mt-1">
            Dua strategi inti yang diterapkan melalui sistem informasi ini: efisiensi harga terjangkau dan kedekatan hubungan dengan pelanggan serta pemasok.
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-stone-700 border-b border-stone-200 text-xs">
                <tr>
                  <th className="px-5 py-3.5 font-semibold w-12">No.</th>
                  <th className="px-5 py-3.5 font-semibold">Strategi</th>
                  <th className="px-5 py-3.5 font-semibold">Dipilih?</th>
                  <th className="px-5 py-3.5 font-semibold">Alasan &amp; Implementasi Sistem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {GENERIC_STRATEGIES.map((row) => (
                  <tr key={row.no} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3.5 font-mono tabular-nums text-stone-500">{row.no}</td>
                    <td className="px-5 py-3.5 font-semibold text-stone-900">{row.strategi}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          row.status.startsWith('YA') ? 'text-emerald-700' : 'text-stone-500'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-stone-600">{row.alasan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
