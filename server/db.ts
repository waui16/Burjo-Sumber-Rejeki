import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import type {
  AnalyticsSnapshot,
  CreateOrderInput,
  DetailPesanan,
  Kategori,
  Menu,
  Pelanggan,
  Pembayaran,
  Pesanan,
  PesananLengkap,
  StatusPesanan,
} from '../src/types.ts';

interface LocalDatabaseState {
  adminHash: string | null;
  kategori: Kategori[];
  menu: Menu[];
  pelanggan: Pelanggan[];
  pesanan: Pesanan[];
  detail_pesanan: DetailPesanan[];
  pembayaran: Pembayaran[];
}

const INITIAL_STATE: LocalDatabaseState = {
  adminHash: null,
  kategori: [
    { id_kategori: 1, nama_kategori: 'Makanan' },
    { id_kategori: 2, nama_kategori: 'Minuman' },
    { id_kategori: 3, nama_kategori: 'Mie Instan' },
    { id_kategori: 4, nama_kategori: 'Snack' },
    { id_kategori: 5, nama_kategori: 'Tambahan' },
  ],
  menu: [
    {
      id_menu: 1,
      nama_menu: 'Indomie Goreng',
      harga: 5000,
      stok: 24,
      id_kategori: 3,
      gambar_url: '/src/assets/images/menu_indomie_goreng_1796131193628.jpg',
      deskripsi: 'Indomie goreng klasik hangat dengan bumbu khas Warmindo dan taburan bawang goreng renyah.',
    },
    {
      id_menu: 2,
      nama_menu: 'Indomie Kuah',
      harga: 5000,
      stok: 25,
      id_kategori: 3,
      gambar_url: '/src/assets/images/menu_indomie_goreng_1796131193628.jpg',
      deskripsi: 'Indomie rebus kuah hangat rasa soto atau ayam bawang yang cocok disantap kapan saja.',
    },
    {
      id_menu: 3,
      nama_menu: 'Es Teh',
      harga: 4000,
      stok: 20,
      id_kategori: 2,
      gambar_url: '/src/assets/images/menu_es_teh_1796131195130.jpg',
      deskripsi: 'Teh melati seduh segar dengan gula murni dan es batu kristal yang menyegarkan.',
    },
    {
      id_menu: 4,
      nama_menu: 'Gorengan',
      harga: 2000,
      stok: 40,
      id_kategori: 4,
      gambar_url: '/src/assets/images/menu_gorengan_1796131196114.jpg',
      deskripsi: 'Aneka gorengan hangat renyah (tempe mendoan, tahu isi, bakwan) lengkap dengan cabai rawit.',
    },
    {
      id_menu: 5,
      nama_menu: 'Telur',
      harga: 3000,
      stok: 15,
      id_kategori: 5,
      gambar_url: '/src/assets/images/menu_indomie_goreng_1796131193628.jpg',
      deskripsi: 'Tambahan telur ayam goreng mata sapi, dadar, atau rebus setengah matang.',
    },
    {
      id_menu: 6,
      nama_menu: 'Bubur Kacang Ijo',
      harga: 7000,
      stok: 30,
      id_kategori: 1,
      gambar_url: '/src/assets/images/menu_bubur_burjo_1796131193072.jpg',
      deskripsi: 'Menu khas Burjo Sumber Rejeki: bubur kacang hijau lembut dengan kuah santan gurih dan gula aren.',
    },
    {
      id_menu: 7,
      nama_menu: 'Bubur Ketan Hitam',
      harga: 7000,
      stok: 22,
      id_kategori: 1,
      gambar_url: '/src/assets/images/menu_bubur_burjo_1796131193072.jpg',
      deskripsi: 'Ketan hitam pulen dimasak perlahan dengan daun pandan dan siraman santan kental.',
    },
  ],
  pelanggan: [
    { id_pelanggan: 1, nama: 'ardi', no_hp: '081234567801' },
    { id_pelanggan: 2, nama: 'wildan', no_hp: '081234567802' },
    { id_pelanggan: 3, nama: 'mojo', no_hp: '081234567803' },
    { id_pelanggan: 4, nama: 'waui', no_hp: '081234567804' },
    { id_pelanggan: 5, nama: 'galih', no_hp: '081234567805' },
  ],
  pesanan: [
    { id_pesanan: 1, tanggal_pesanan: '2026-11-01', total_harga: 10000, status: 'Selesai', id_pelanggan: 1, tipe_pesanan: 'Makan di Tempat' },
    { id_pesanan: 2, tanggal_pesanan: '2026-11-02', total_harga: 9000, status: 'Selesai', id_pelanggan: 2, tipe_pesanan: 'Makan di Tempat' },
    { id_pesanan: 3, tanggal_pesanan: '2026-11-03', total_harga: 12000, status: 'Diproses', id_pelanggan: 3, tipe_pesanan: 'Bawa Pulang' },
    { id_pesanan: 4, tanggal_pesanan: '2026-11-04', total_harga: 7000, status: 'Selesai', id_pelanggan: 4, tipe_pesanan: 'Makan di Tempat' },
    { id_pesanan: 5, tanggal_pesanan: '2026-11-05', total_harga: 10000, status: 'Diproses', id_pelanggan: 5, tipe_pesanan: 'GoFood' },
  ],
  detail_pesanan: [
    { id_detail: 1, jumlah: 2, subtotal: 10000, harga_satuan: 5000, id_pesanan: 1, id_menu: 1 },
    { id_detail: 2, jumlah: 1, subtotal: 9000, harga_satuan: 9000, id_pesanan: 2, id_menu: 3 },
    { id_detail: 3, jumlah: 2, subtotal: 12000, harga_satuan: 6000, id_pesanan: 3, id_menu: 1 },
    { id_detail: 4, jumlah: 1, subtotal: 7000, harga_satuan: 7000, id_pesanan: 4, id_menu: 2 },
    { id_detail: 5, jumlah: 2, subtotal: 10000, harga_satuan: 5000, id_pesanan: 5, id_menu: 1 },
  ],
  pembayaran: [
    { id_pembayaran: 1, tanggal_pembayaran: '2026-11-01', jumlah_bayar: 10000, metode_pembayaran: 'Tunai', id_pesanan: 1 },
    { id_pembayaran: 2, tanggal_pembayaran: '2026-11-02', jumlah_bayar: 9000, metode_pembayaran: 'QRIS', id_pesanan: 2 },
    { id_pembayaran: 3, tanggal_pembayaran: '2026-11-03', jumlah_bayar: 12000, metode_pembayaran: 'Tunai', id_pesanan: 3 },
    { id_pembayaran: 4, tanggal_pembayaran: '2026-11-04', jumlah_bayar: 7000, metode_pembayaran: 'QRIS', id_pesanan: 4 },
    { id_pembayaran: 5, tanggal_pembayaran: '2026-11-05', jumlah_bayar: 10000, metode_pembayaran: 'Tunai', id_pesanan: 5 },
  ],
};

const DATA_FILE_PATH = process.env.VERCEL
  ? path.join('/tmp', 'burjo-sumber-rejeki-db.json')
  : path.join(process.cwd(), 'data', 'burjo-db.json');

let memoryFallbackState: LocalDatabaseState = structuredClone(INITIAL_STATE);

function readLocalState(): LocalDatabaseState {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as LocalDatabaseState;
      memoryFallbackState = parsed;
      return parsed;
    }
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(INITIAL_STATE, null, 2), 'utf8');
    memoryFallbackState = structuredClone(INITIAL_STATE);
    return memoryFallbackState;
  } catch {
    return memoryFallbackState;
  }
}

function writeLocalState(next: LocalDatabaseState): void {
  memoryFallbackState = next;
  try {
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(next, null, 2), 'utf8');
  } catch {
    // Keep memory state if filesystem is read-only
  }
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
  );
}

export function getAdminHash(): string | null {
  return readLocalState().adminHash;
}

export function saveAdminHash(hash: string): void {
  const state = readLocalState();
  state.adminHash = hash;
  writeLocalState(state);
}

export async function listKategori(): Promise<Kategori[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('kategori').select('*').order('id_kategori', { ascending: true });
    if (!error && data) return data as Kategori[];
  }
  return readLocalState().kategori;
}

export async function listMenu(): Promise<Menu[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const [menuRes, katRes] = await Promise.all([
      sb.from('menu').select('*').order('id_menu', { ascending: true }),
      sb.from('kategori').select('*'),
    ]);
    if (!menuRes.error && menuRes.data) {
      const katMap = new Map<number, string>(
        ((katRes.data as Kategori[]) || []).map((k) => [k.id_kategori, k.nama_kategori])
      );
      return (menuRes.data as Menu[]).map((m) => ({
        ...m,
        harga: Number(m.harga),
        stok: Number(m.stok),
        nama_kategori: katMap.get(m.id_kategori) || 'Lainnya',
      }));
    }
  }
  const state = readLocalState();
  const katMap = new Map<number, string>(state.kategori.map((k) => [k.id_kategori, k.nama_kategori]));
  return state.menu.map((m) => ({
    ...m,
    nama_kategori: katMap.get(m.id_kategori) || 'Lainnya',
  }));
}

export async function createMenu(input: Omit<Menu, 'id_menu'>): Promise<Menu> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('menu')
      .insert({
        nama_menu: input.nama_menu,
        harga: input.harga,
        stok: input.stok,
        id_kategori: input.id_kategori,
        gambar_url: input.gambar_url || null,
        deskripsi: input.deskripsi || null,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    const kats = await listKategori();
    const katName = kats.find((k) => k.id_kategori === data.id_kategori)?.nama_kategori || 'Lainnya';
    return { ...(data as Menu), harga: Number(data.harga), stok: Number(data.stok), nama_kategori: katName };
  }

  const state = readLocalState();
  const nextId = state.menu.reduce((max, item) => Math.max(max, item.id_menu), 0) + 1;
  const created: Menu = {
    id_menu: nextId,
    nama_menu: input.nama_menu,
    harga: Number(input.harga),
    stok: Number(input.stok),
    id_kategori: Number(input.id_kategori),
    gambar_url: input.gambar_url || null,
    deskripsi: input.deskripsi || null,
  };
  state.menu.push(created);
  writeLocalState(state);
  const katName = state.kategori.find((k) => k.id_kategori === created.id_kategori)?.nama_kategori || 'Lainnya';
  return { ...created, nama_kategori: katName };
}

export async function updateMenu(idMenu: number, patch: Partial<Omit<Menu, 'id_menu'>>): Promise<Menu> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const updatePayload: Record<string, unknown> = {};
    if (patch.nama_menu !== undefined) updatePayload.nama_menu = patch.nama_menu;
    if (patch.harga !== undefined) updatePayload.harga = patch.harga;
    if (patch.stok !== undefined) updatePayload.stok = patch.stok;
    if (patch.id_kategori !== undefined) updatePayload.id_kategori = patch.id_kategori;
    if (patch.gambar_url !== undefined) updatePayload.gambar_url = patch.gambar_url;
    if (patch.deskripsi !== undefined) updatePayload.deskripsi = patch.deskripsi;

    const { data, error } = await sb
      .from('menu')
      .update(updatePayload)
      .eq('id_menu', idMenu)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message || 'Menu tidak ditemukan');
    const kats = await listKategori();
    const katName = kats.find((k) => k.id_kategori === data.id_kategori)?.nama_kategori || 'Lainnya';
    return { ...(data as Menu), harga: Number(data.harga), stok: Number(data.stok), nama_kategori: katName };
  }

  const state = readLocalState();
  const idx = state.menu.findIndex((m) => m.id_menu === idMenu);
  if (idx === -1) throw new Error('Menu tidak ditemukan');
  state.menu[idx] = {
    ...state.menu[idx],
    ...patch,
    id_menu: idMenu,
  };
  writeLocalState(state);
  const katName = state.kategori.find((k) => k.id_kategori === state.menu[idx].id_kategori)?.nama_kategori || 'Lainnya';
  return { ...state.menu[idx], nama_kategori: katName };
}

export async function deleteMenu(idMenu: number): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: used } = await sb.from('detail_pesanan').select('id_detail').eq('id_menu', idMenu).limit(1);
    if (used && used.length > 0) {
      throw new Error('Menu sudah tercatat dalam riwayat detail_pesanan. Set stok ke 0 jika habis.');
    }
    const { error } = await sb.from('menu').delete().eq('id_menu', idMenu);
    if (error) throw new Error(error.message);
    return;
  }

  const state = readLocalState();
  const isReferenced = state.detail_pesanan.some((d) => d.id_menu === idMenu);
  if (isReferenced) {
    throw new Error('Menu sudah tercatat dalam riwayat detail_pesanan. Set stok ke 0 jika habis.');
  }
  const next = state.menu.filter((m) => m.id_menu !== idMenu);
  if (next.length === state.menu.length) throw new Error('Menu tidak ditemukan');
  state.menu = next;
  writeLocalState(state);
}

export async function listPelanggan(): Promise<Array<Pelanggan & { jumlah_pesanan: number; total_belanja: number }>> {
  const [pelanggans, pesanans] = await Promise.all([rawListPelanggan(), rawListPesanan()]);
  return pelanggans.map((p) => {
    const owned = pesanans.filter((o) => o.id_pelanggan === p.id_pelanggan);
    return {
      ...p,
      jumlah_pesanan: owned.length,
      total_belanja: owned.reduce((sum, o) => sum + Number(o.total_harga), 0),
    };
  });
}

async function rawListPelanggan(): Promise<Pelanggan[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('pelanggan').select('*').order('id_pelanggan', { ascending: true });
    if (!error && data) return data as Pelanggan[];
  }
  return readLocalState().pelanggan;
}

async function rawListPesanan(): Promise<Pesanan[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from('pesanan').select('*').order('id_pesanan', { ascending: false });
    if (!error && data) {
      return (data as Pesanan[]).map((p) => ({ ...p, total_harga: Number(p.total_harga) }));
    }
  }
  return [...readLocalState().pesanan].sort((a, b) => b.id_pesanan - a.id_pesanan);
}

export async function deletePelanggan(idPelanggan: number): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: used } = await sb.from('pesanan').select('id_pesanan').eq('id_pelanggan', idPelanggan).limit(1);
    if (used && used.length > 0) {
      throw new Error('Pelanggan memiliki riwayat pesanan aktif dan tidak dapat dihapus (Foreign Key Constraint).');
    }
    const { error } = await sb.from('pelanggan').delete().eq('id_pelanggan', idPelanggan);
    if (error) throw new Error(error.message);
    return;
  }

  const state = readLocalState();
  if (state.pesanan.some((p) => p.id_pelanggan === idPelanggan)) {
    throw new Error('Pelanggan memiliki riwayat pesanan aktif dan tidak dapat dihapus (Foreign Key Constraint).');
  }
  const next = state.pelanggan.filter((p) => p.id_pelanggan !== idPelanggan);
  if (next.length === state.pelanggan.length) throw new Error('Pelanggan tidak ditemukan');
  state.pelanggan = next;
  writeLocalState(state);
}

export async function listPesananLengkap(query?: string): Promise<PesananLengkap[]> {
  const sb = getSupabaseAdmin();
  let pesanans: Pesanan[] = [];
  let pelanggans: Pelanggan[] = [];
  let details: DetailPesanan[] = [];
  let pembayarans: Pembayaran[] = [];
  let menus: Menu[] = [];

  if (sb) {
    const [pRes, pelRes, detRes, bayRes, menRes] = await Promise.all([
      sb.from('pesanan').select('*').order('id_pesanan', { ascending: false }),
      sb.from('pelanggan').select('*'),
      sb.from('detail_pesanan').select('*'),
      sb.from('pembayaran').select('*'),
      sb.from('menu').select('*'),
    ]);
    if (!pRes.error && pRes.data) {
      pesanans = (pRes.data as Pesanan[]).map((p) => ({ ...p, total_harga: Number(p.total_harga) }));
      pelanggans = (pelRes.data as Pelanggan[]) || [];
      details = ((detRes.data as DetailPesanan[]) || []).map((d) => ({
        ...d,
        subtotal: Number(d.subtotal),
        harga_satuan: Number(d.harga_satuan),
      }));
      pembayarans = ((bayRes.data as Pembayaran[]) || []).map((b) => ({
        ...b,
        jumlah_bayar: Number(b.jumlah_bayar),
      }));
      menus = (menRes.data as Menu[]) || [];
    }
  } else {
    const state = readLocalState();
    pesanans = [...state.pesanan].sort((a, b) => b.id_pesanan - a.id_pesanan);
    pelanggans = state.pelanggan;
    details = state.detail_pesanan;
    pembayarans = state.pembayaran;
    menus = state.menu;
  }

  const pelMap = new Map(pelanggans.map((p) => [p.id_pelanggan, p]));
  const menuMap = new Map(menus.map((m) => [m.id_menu, m.nama_menu]));
  const bayMap = new Map(pembayarans.map((b) => [b.id_pesanan, b]));

  const hydrated: PesananLengkap[] = pesanans.map((p) => ({
    ...p,
    pelanggan: pelMap.get(p.id_pelanggan) || { id_pelanggan: p.id_pelanggan, nama: 'Pelanggan', no_hp: '-' },
    detail_pesanan: details
      .filter((d) => d.id_pesanan === p.id_pesanan)
      .map((d) => ({ ...d, nama_menu: menuMap.get(d.id_menu) || `Menu #${d.id_menu}` })),
    pembayaran: bayMap.get(p.id_pesanan) || null,
  }));

  if (!query || !query.trim()) return hydrated;
  const q = query.trim().toLowerCase();
  return hydrated.filter(
    (item) =>
      String(item.id_pesanan) === q ||
      `#${item.id_pesanan}` === q ||
      item.pelanggan.nama.toLowerCase().includes(q) ||
      item.pelanggan.no_hp.toLowerCase().includes(q)
  );
}

export async function createOrder(input: CreateOrderInput): Promise<PesananLengkap> {
  const tipePesanan = input.tipe_pesanan || 'Makan di Tempat';
  const rawNama = (input.nama ?? '').trim();
  const rawHp = (input.no_hp ?? '').trim();
  // Makan di Tempat boleh tanpa nama dan nomor HP; layanan lain tetap wajib.
  if (tipePesanan !== 'Makan di Tempat' && (!rawNama || !rawHp)) {
    throw new Error('Nama pelanggan dan nomor HP wajib diisi untuk Bawa Pulang atau pesanan online.');
  }
  const cleanNama = rawNama || 'Pelanggan Umum';
  const cleanHp = rawHp || '-';
  const tanpaNomor = cleanHp === '-';
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Pilih minimal 1 item menu untuk membuat pesanan.');
  }

  const today = new Date().toISOString().slice(0, 10);
  const sb = getSupabaseAdmin();

  if (sb) {
    const menus = await listMenu();
    const menuMap = new Map(menus.map((m) => [m.id_menu, m]));

    let totalHarga = 0;
    const computedItems: Array<{ menu: Menu; jumlah: number; subtotal: number }> = [];

    for (const item of input.items) {
      const qty = Math.floor(Number(item.jumlah));
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new Error('Jumlah pesanan tidak valid.');
      }
      const foundMenu = menuMap.get(Number(item.id_menu));
      if (!foundMenu) throw new Error(`Menu ID ${item.id_menu} tidak ditemukan.`);
      if (foundMenu.stok < qty) {
        throw new Error(`Stok ${foundMenu.nama_menu} tersisa ${foundMenu.stok}, tidak mencukupi untuk ${qty} porsi.`);
      }
      const subtotal = Number(foundMenu.harga) * qty;
      totalHarga += subtotal;
      computedItems.push({ menu: foundMenu, jumlah: qty, subtotal });
    }

    // Find or insert pelanggan
    let pelangganRow: Pelanggan | null = null;
    let pelQuery = sb.from('pelanggan').select('*').eq('no_hp', cleanHp);
    if (tanpaNomor) pelQuery = pelQuery.eq('nama', cleanNama);
    const { data: existingPel } = await pelQuery.limit(1);
    if (existingPel && existingPel.length > 0) {
      pelangganRow = existingPel[0] as Pelanggan;
    } else {
      const { data: newPel, error: pelErr } = await sb
        .from('pelanggan')
        .insert({ nama: cleanNama, no_hp: cleanHp })
        .select('*')
        .single();
      if (pelErr || !newPel) throw new Error(pelErr?.message || 'Gagal menyimpan data pelanggan.');
      pelangganRow = newPel as Pelanggan;
    }

    const { data: newPesanan, error: pesErr } = await sb
      .from('pesanan')
      .insert({
        tanggal_pesanan: today,
        total_harga: totalHarga,
        status: 'Diproses',
        id_pelanggan: pelangganRow.id_pelanggan,
        tipe_pesanan: tipePesanan,
        catatan: input.catatan?.trim() || null,
      })
      .select('*')
      .single();
    if (pesErr || !newPesanan) throw new Error(pesErr?.message || 'Gagal membuat pesanan.');

    const detailRows = computedItems.map((ci) => ({
      jumlah: ci.jumlah,
      subtotal: ci.subtotal,
      harga_satuan: ci.menu.harga,
      id_pesanan: newPesanan.id_pesanan,
      id_menu: ci.menu.id_menu,
    }));
    const { data: insertedDetails, error: detErr } = await sb.from('detail_pesanan').insert(detailRows).select('*');
    if (detErr) throw new Error(detErr.message);

    // Decrement stok
    for (const ci of computedItems) {
      await sb
        .from('menu')
        .update({ stok: ci.menu.stok - ci.jumlah })
        .eq('id_menu', ci.menu.id_menu);
    }

    const { data: insertedPay, error: payErr } = await sb
      .from('pembayaran')
      .insert({
        tanggal_pembayaran: today,
        jumlah_bayar: totalHarga,
        metode_pembayaran: input.metode_pembayaran,
        id_pesanan: newPesanan.id_pesanan,
      })
      .select('*')
      .single();
    if (payErr) throw new Error(payErr.message);

    return {
      ...(newPesanan as Pesanan),
      total_harga: Number(newPesanan.total_harga),
      pelanggan: pelangganRow,
      detail_pesanan: ((insertedDetails as DetailPesanan[]) || []).map((d) => ({
        ...d,
        subtotal: Number(d.subtotal),
        harga_satuan: Number(d.harga_satuan),
        nama_menu: menuMap.get(d.id_menu)?.nama_menu || `Menu #${d.id_menu}`,
      })),
      pembayaran: insertedPay
        ? { ...(insertedPay as Pembayaran), jumlah_bayar: Number(insertedPay.jumlah_bayar) }
        : null,
    };
  }

  // Local persistent store path
  const state = readLocalState();
  const menuMap = new Map(state.menu.map((m) => [m.id_menu, m]));
  let totalHarga = 0;
  const computedItems: Array<{ menu: Menu; jumlah: number; subtotal: number }> = [];

  for (const item of input.items) {
    const qty = Math.floor(Number(item.jumlah));
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('Jumlah pesanan tidak valid.');
    }
    const foundMenu = menuMap.get(Number(item.id_menu));
    if (!foundMenu) throw new Error(`Menu ID ${item.id_menu} tidak ditemukan.`);
    if (foundMenu.stok < qty) {
      throw new Error(`Stok ${foundMenu.nama_menu} tersisa ${foundMenu.stok}, tidak mencukupi untuk ${qty} porsi.`);
    }
    const subtotal = Number(foundMenu.harga) * qty;
    totalHarga += subtotal;
    computedItems.push({ menu: foundMenu, jumlah: qty, subtotal });
  }

  let pelangganRow = state.pelanggan.find(
    (p) => p.no_hp === cleanHp && (!tanpaNomor || p.nama === cleanNama)
  );
  if (!pelangganRow) {
    const nextPelId = state.pelanggan.reduce((max, p) => Math.max(max, p.id_pelanggan), 0) + 1;
    pelangganRow = { id_pelanggan: nextPelId, nama: cleanNama, no_hp: cleanHp };
    state.pelanggan.push(pelangganRow);
  } else if (!tanpaNomor) {
    pelangganRow.nama = cleanNama;
  }

  const nextPesId = state.pesanan.reduce((max, p) => Math.max(max, p.id_pesanan), 0) + 1;
  const pesananRow: Pesanan = {
    id_pesanan: nextPesId,
    tanggal_pesanan: today,
    total_harga: totalHarga,
    status: 'Diproses',
    id_pelanggan: pelangganRow.id_pelanggan,
    tipe_pesanan: tipePesanan,
    catatan: input.catatan?.trim() || null,
    created_at: new Date().toISOString(),
  };
  state.pesanan.push(pesananRow);

  let nextDetailId = state.detail_pesanan.reduce((max, d) => Math.max(max, d.id_detail), 0) + 1;
  const createdDetails: DetailPesanan[] = [];
  for (const ci of computedItems) {
    ci.menu.stok -= ci.jumlah;
    const det: DetailPesanan = {
      id_detail: nextDetailId++,
      jumlah: ci.jumlah,
      subtotal: ci.subtotal,
      harga_satuan: ci.menu.harga,
      id_pesanan: pesananRow.id_pesanan,
      id_menu: ci.menu.id_menu,
      nama_menu: ci.menu.nama_menu,
    };
    state.detail_pesanan.push(det);
    createdDetails.push(det);
  }

  const nextPayId = state.pembayaran.reduce((max, b) => Math.max(max, b.id_pembayaran), 0) + 1;
  const payRow: Pembayaran = {
    id_pembayaran: nextPayId,
    tanggal_pembayaran: today,
    jumlah_bayar: totalHarga,
    metode_pembayaran: input.metode_pembayaran,
    id_pesanan: pesananRow.id_pesanan,
  };
  state.pembayaran.push(payRow);

  writeLocalState(state);

  return {
    ...pesananRow,
    pelanggan: pelangganRow,
    detail_pesanan: createdDetails,
    pembayaran: payRow,
  };
}

export async function updatePesananStatus(idPesanan: number, status: StatusPesanan): Promise<PesananLengkap> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: current, error: fetchErr } = await sb
      .from('pesanan')
      .select('*')
      .eq('id_pesanan', idPesanan)
      .single();
    if (fetchErr || !current) throw new Error('Pesanan tidak ditemukan.');

    const { error } = await sb.from('pesanan').update({ status }).eq('id_pesanan', idPesanan);
    if (error) throw new Error(error.message);

    // Restore stock if order transitions to Dibatalkan from non-cancelled
    if (status === 'Dibatalkan' && current.status !== 'Dibatalkan') {
      const { data: details, error: detErr } = await sb.from('detail_pesanan').select('*').eq('id_pesanan', idPesanan);
      if (detErr) throw new Error(`Status berubah, tetapi rincian pesanan gagal dibaca: ${detErr.message}`);
      for (const d of (details || []) as DetailPesanan[]) {
        const { data: menuItem, error: menuErr } = await sb
          .from('menu')
          .select('stok')
          .eq('id_menu', d.id_menu)
          .single();
        if (menuErr || !menuItem) continue; // menu sudah dihapus
        const { data: updatedRows, error: stokErr } = await sb
          .from('menu')
          .update({ stok: Number(menuItem.stok) + Number(d.jumlah) })
          .eq('id_menu', d.id_menu)
          .select('id_menu');
        if (stokErr) throw new Error(`Status berubah, tetapi stok gagal dikembalikan: ${stokErr.message}`);
        if (!updatedRows || updatedRows.length === 0) {
          throw new Error(
            'Status berubah, tetapi stok tidak dapat diperbarui. Periksa izin tulis tabel menu di Supabase (jalankan supabase/izin-tambahan.sql atau pakai SUPABASE_SERVICE_ROLE_KEY).'
          );
        }
      }
    }

    const list = await listPesananLengkap(String(idPesanan));
    const updated = list.find((p) => p.id_pesanan === idPesanan);
    if (!updated) throw new Error('Pesanan tidak ditemukan setelah pembaruan.');
    return updated;
  }

  const state = readLocalState();
  const order = state.pesanan.find((p) => p.id_pesanan === idPesanan);
  if (!order) throw new Error('Pesanan tidak ditemukan.');

  if (status === 'Dibatalkan' && order.status !== 'Dibatalkan') {
    const details = state.detail_pesanan.filter((d) => d.id_pesanan === idPesanan);
    for (const d of details) {
      const m = state.menu.find((item) => item.id_menu === d.id_menu);
      if (m) m.stok += d.jumlah;
    }
  }
  order.status = status;
  writeLocalState(state);

  const all = await listPesananLengkap(String(idPesanan));
  const updated = all.find((p) => p.id_pesanan === idPesanan);
  if (!updated) throw new Error('Pesanan tidak ditemukan.');
  return updated;
}

export async function getAnalyticsSnapshot(): Promise<AnalyticsSnapshot> {
  const [menus, pesanans, pelanggans] = await Promise.all([
    listMenu(),
    listPesananLengkap(),
    rawListPelanggan(),
  ]);

  const statusMap = new Map<string, number>();
  for (const p of pesanans) {
    statusMap.set(p.status, (statusMap.get(p.status) || 0) + 1);
  }

  const payMap = new Map<string, { total: number; count: number }>();
  let totalPendapatan = 0;
  for (const p of pesanans) {
    if (p.status !== 'Dibatalkan' && p.pembayaran) {
      const m = p.pembayaran.metode_pembayaran;
      const cur = payMap.get(m) || { total: 0, count: 0 };
      cur.total += Number(p.pembayaran.jumlah_bayar);
      cur.count += 1;
      payMap.set(m, cur);
      totalPendapatan += Number(p.pembayaran.jumlah_bayar);
    }
  }

  const stokMenipis = menus.filter((m) => m.stok < 25).sort((a, b) => a.stok - b.stok);

  return {
    status_rekap: Array.from(statusMap.entries()).map(([status, jumlah_pesanan]) => ({
      status,
      jumlah_pesanan,
    })),
    pembayaran_rekap: Array.from(payMap.entries()).map(([metode_pembayaran, val]) => ({
      metode_pembayaran,
      total_pembayaran: val.total,
      jumlah_transaksi: val.count,
    })),
    stok_menipis: stokMenipis,
    total_pendapatan: totalPendapatan,
    total_pesanan: pesanans.length,
    total_pelanggan: pelanggans.length,
    total_menu: menus.length,
    database_provider: isSupabaseConfigured() ? 'supabase' : 'local',
  };
}
