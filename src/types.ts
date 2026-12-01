export type StatusPesanan = 'Diproses' | 'Selesai' | 'Dibatalkan';
export type MetodePembayaran = 'Tunai' | 'QRIS' | 'Transfer';
export type TipePesanan =
  | 'Makan di Tempat'
  | 'Bawa Pulang'
  | 'GoFood'
  | 'GrabFood'
  | 'ShopeeFood';

export interface Kategori {
  id_kategori: number;
  nama_kategori: string;
}

export interface Menu {
  id_menu: number;
  nama_menu: string;
  harga: number;
  stok: number;
  id_kategori: number;
  gambar_url?: string | null;
  deskripsi?: string | null;
  nama_kategori?: string;
}

export interface Pelanggan {
  id_pelanggan: number;
  nama: string;
  no_hp: string;
}

export interface Pesanan {
  id_pesanan: number;
  tanggal_pesanan: string;
  total_harga: number;
  status: StatusPesanan;
  id_pelanggan: number;
  tipe_pesanan?: TipePesanan;
  catatan?: string | null;
  created_at?: string;
}

export interface DetailPesanan {
  id_detail: number;
  jumlah: number;
  subtotal: number;
  harga_satuan: number;
  id_pesanan: number;
  id_menu: number;
  nama_menu?: string;
}

export interface Pembayaran {
  id_pembayaran: number;
  tanggal_pembayaran: string;
  jumlah_bayar: number;
  metode_pembayaran: MetodePembayaran;
  id_pesanan: number;
}

export interface PesananLengkap extends Pesanan {
  pelanggan: Pelanggan;
  detail_pesanan: DetailPesanan[];
  pembayaran: Pembayaran | null;
}

export interface StatusRekap {
  status: string;
  jumlah_pesanan: number;
}

export interface PembayaranRekap {
  metode_pembayaran: string;
  total_pembayaran: number;
  jumlah_transaksi: number;
}

export interface AnalyticsSnapshot {
  status_rekap: StatusRekap[];
  pembayaran_rekap: PembayaranRekap[];
  stok_menipis: Menu[];
  total_pendapatan: number;
  total_pesanan: number;
  total_pelanggan: number;
  total_menu: number;
  database_provider: 'supabase' | 'local';
}

export interface CreateOrderInput {
  nama: string;
  no_hp: string;
  metode_pembayaran: MetodePembayaran;
  tipe_pesanan?: TipePesanan;
  catatan?: string;
  items: Array<{
    id_menu: number;
    jumlah: number;
  }>;
}

export interface RealtimeEventMessage {
  type: 'pesanan:created' | 'pesanan:updated' | 'menu:updated' | 'pelanggan:updated';
  payload?: unknown;
  timestamp: string;
}
