import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatRupiah } from '../lib/api';
import type { MetodePembayaran, TipePesanan } from '../types';
import { MenuImage } from './MenuImage';

export function CartDrawer() {
  const {
    cart,
    cartTotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    submitOrder,
    navigate,
  } = useStore();

  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');
  const [tipePesanan, setTipePesanan] = useState<TipePesanan>('Makan di Tempat');
  const [metodePembayaran, setMetodePembayaran] = useState<MetodePembayaran>('Tunai');
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!cartOpen) return null;

  // Nama dan nomor HP hanya wajib untuk Bawa Pulang dan pesanan online.
  const dataWajib = tipePesanan !== 'Makan di Tempat';

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (dataWajib && (!nama.trim() || !noHp.trim())) {
      setFormError('Masukkan nama pelanggan dan nomor HP aktif.');
      return;
    }
    setSubmitting(true);
    try {
      await submitOrder({
        nama: nama.trim(),
        no_hp: noHp.trim(),
        metode_pembayaran: metodePembayaran,
        tipe_pesanan: tipePesanan,
        catatan: catatan.trim() || undefined,
      });
      setNama('');
      setNoHp('');
      setCatatan('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengirim pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Keranjang Pesanan">
      <div
        className="fixed inset-0 bg-stone-950/45 backdrop-blur-[1px]"
        onClick={() => setCartOpen(false)}
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-stone-200 shadow-xl">
        <div className="px-6 py-5 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-stone-900">Keranjang Pesanan</h2>
            <p className="text-xs text-stone-500 mt-0.5">Burjo Sumber Rejeki · Transaksi langsung tercatat</p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Tutup keranjang"
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {cart.length === 0 ? (
            <div className="py-14 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-stone-900">Keranjang masih kosong</p>
                <p className="text-xs text-stone-500 mt-1">
                  Pilih Indomie, Bubur Kacang Ijo, Es Teh, atau Gorengan terlebih dahulu.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('menu');
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
              >
                Jelajahi Menu
              </button>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-stone-200">
                {cart.map((item) => (
                  <li key={item.menu.id_menu} className="py-3.5 flex items-center gap-3.5">
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
                      <MenuImage item={item.menu} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-stone-900 truncate">{item.menu.nama_menu}</p>
                      <p className="text-xs font-mono tabular-nums text-stone-500">
                        {formatRupiah(item.menu.harga)} · Stok {item.menu.stok}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.menu.id_menu, item.jumlah - 1)}
                        aria-label={`Kurangi ${item.menu.nama_menu}`}
                        className="w-7 h-7 rounded-md border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-mono tabular-nums font-medium">
                        {item.jumlah}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.menu.id_menu, item.jumlah + 1)}
                        disabled={item.jumlah >= item.menu.stok}
                        aria-label={`Tambah ${item.menu.nama_menu}`}
                        className="w-7 h-7 rounded-md border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.menu.id_menu)}
                        aria-label={`Hapus ${item.menu.nama_menu}`}
                        className="p-1.5 text-stone-400 hover:text-red-600 cursor-pointer ml-0.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <form id="checkout-form" onSubmit={handleCheckout} className="space-y-4 pt-4 border-t border-stone-200">
                <h3 className="text-sm font-semibold text-stone-900">Data Pelanggan & Pembayaran</h3>

                {formError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="cust-name" className="block text-xs font-medium text-stone-700 mb-1">
                    Nama Pelanggan{!dataWajib && ' (opsional)'}
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required={dataWajib}
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Ardi / Budi"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-medium text-stone-700 mb-1">
                    Nomor HP / WhatsApp{!dataWajib && ' (opsional)'}
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required={dataWajib}
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full px-3 py-2 text-sm font-mono border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="order-type" className="block text-xs font-medium text-stone-700 mb-1">
                      Layanan
                    </label>
                    <select
                      id="order-type"
                      value={tipePesanan}
                      onChange={(e) => setTipePesanan(e.target.value as TipePesanan)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    >
                      <option value="Makan di Tempat">Makan di Tempat</option>
                      <option value="Bawa Pulang">Bawa Pulang</option>
                      <option value="GoFood">GoFood</option>
                      <option value="GrabFood">GrabFood</option>
                      <option value="ShopeeFood">ShopeeFood</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pay-method" className="block text-xs font-medium text-stone-700 mb-1">
                      Pembayaran
                    </label>
                    <select
                      id="pay-method"
                      value={metodePembayaran}
                      onChange={(e) => setMetodePembayaran(e.target.value as MetodePembayaran)}
                      className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    >
                      <option value="Tunai">Tunai</option>
                      <option value="QRIS">QRIS</option>
                      <option value="Transfer">Transfer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="order-note" className="block text-xs font-medium text-stone-700 mb-1">
                    Catatan Tambahan (opsional)
                  </label>
                  <input
                    id="order-note"
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Telur setengah matang, es sedikit"
                    className="w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  />
                </div>
              </form>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Total Pembayaran</span>
              <span className="text-lg font-bold font-mono tabular-nums text-stone-900">
                {formatRupiah(cartTotal)}
              </span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Memproses Pesanan...' : 'Kirim Pesanan Sekarang'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
