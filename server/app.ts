import express, { type Express, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import type { CreateOrderInput, RealtimeEventMessage, StatusPesanan } from '../src/types.ts';
import {
  hashPassword,
  requireAdminAuth,
  signAdminToken,
  verifyEnvPasscode,
  verifyPasswordHash,
} from './auth.ts';
import {
  createMenu,
  createOrder,
  deleteMenu,
  deletePelanggan,
  getAdminHash,
  getAnalyticsSnapshot,
  isSupabaseConfigured,
  listKategori,
  listMenu,
  listPelanggan,
  listPesananLengkap,
  saveAdminHash,
  updateMenu,
  updatePesananStatus,
} from './db.ts';

export type BroadcastFn = (event: RealtimeEventMessage) => void;

export function createApiApp(onBroadcast?: BroadcastFn): Express {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '3mb' }));

  const broadcast = (type: RealtimeEventMessage['type'], payload?: unknown) => {
    if (onBroadcast) {
      onBroadcast({
        type,
        payload,
        timestamp: new Date().toISOString(),
      });
    }
  };

  // Health & config status (public, non-sensitive)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'burjo-sumber-rejeki',
      database: isSupabaseConfigured() ? 'supabase' : 'local',
      vercelReady: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Serve Supabase DDL script cleanly
  app.get('/api/schema-sql', (_req: Request, res: Response) => {
    try {
      const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
      if (fs.existsSync(schemaPath)) {
        const sql = fs.readFileSync(schemaPath, 'utf8');
        res.type('text/plain; charset=utf-8').send(sql);
        return;
      }
      res.status(404).json({ error: 'File schema.sql tidak ditemukan.' });
    } catch {
      res.status(500).json({ error: 'Gagal membaca schema.sql.' });
    }
  });

  // Serve project ZIP archive for download
  app.get('/api/download-zip', (_req: Request, res: Response) => {
    try {
      const zipPath = path.resolve(process.cwd(), 'burjo-sumber-rejeki.zip');
      if (fs.existsSync(zipPath)) {
        res.download(zipPath, 'burjo-sumber-rejeki.zip');
        return;
      }
      res.status(404).json({ error: 'Arsip ZIP belum tersedia.' });
    } catch {
      res.status(500).json({ error: 'Gagal mengunduh arsip ZIP.' });
    }
  });

  // Public Catalog Endpoints
  app.get('/api/kategori', async (_req: Request, res: Response) => {
    try {
      const data = await listKategori();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Gagal memuat data kategori.' });
    }
  });

  app.get('/api/menu', async (_req: Request, res: Response) => {
    try {
      const data = await listMenu();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Gagal memuat daftar menu.' });
    }
  });

  // Public Order Placement & Tracking
  app.get('/api/pesanan', async (req: Request, res: Response) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const data = await listPesananLengkap(q);
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Gagal memuat data pesanan.' });
    }
  });

  app.post('/api/pesanan', async (req: Request, res: Response) => {
    try {
      const body = req.body as Partial<CreateOrderInput>;
      if (!body) {
        res.status(400).json({ error: 'Data pesanan tidak valid.' });
        return;
      }
      if (!['Tunai', 'QRIS', 'Transfer'].includes(String(body.metode_pembayaran))) {
        res.status(400).json({ error: 'Metode pembayaran harus Tunai, QRIS, atau Transfer.' });
        return;
      }
      if (!Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Keranjang pesanan masih kosong.' });
        return;
      }

      const created = await createOrder({
        nama: typeof body.nama === 'string' ? body.nama : '',
        no_hp: typeof body.no_hp === 'string' ? body.no_hp : '',
        metode_pembayaran: body.metode_pembayaran as CreateOrderInput['metode_pembayaran'],
        tipe_pesanan: body.tipe_pesanan,
        catatan: body.catatan,
        items: body.items,
      });

      broadcast('pesanan:created', created);
      broadcast('menu:updated');
      res.status(201).json(created);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memproses pesanan.';
      res.status(400).json({ error: message });
    }
  });

  // Public Analytics Snapshot (SQL Query Recaps for SIM1/SIM2 & Overview)
  app.get('/api/analytics', async (_req: Request, res: Response) => {
    try {
      const snapshot = await getAnalyticsSnapshot();
      res.json(snapshot);
    } catch {
      res.status(500).json({ error: 'Gagal memuat ringkasan analitik.' });
    }
  });

  // Admin Auth Status & Setup/Login
  app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const storedHash = getAdminHash();
    if (storedHash) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode sudah dikonfigurasi melalui environment server.' });
      return;
    }
    if (getAdminHash()) {
      res.status(403).json({ error: 'Akun admin sudah diklaim. Silakan masuk menggunakan kata sandi yang terdaftar.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Kata sandi admin minimal 6 karakter.' });
      return;
    }
    const hashed = hashPassword(password);
    saveAdminHash(hashed);
    const token = signAdminToken('admin');
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!password) {
      res.status(400).json({ error: 'Masukkan kata sandi admin.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        res.status(401).json({ error: 'Kata sandi admin tidak sesuai.' });
        return;
      }
      res.json({ token: signAdminToken('admin') });
      return;
    }

    const storedHash = getAdminHash();
    if (!storedHash) {
      res.status(400).json({ error: 'Kata sandi admin belum dibuat. Silakan lakukan aktivasi awal.' });
      return;
    }

    if (!verifyPasswordHash(password, storedHash)) {
      res.status(401).json({ error: 'Kata sandi admin tidak sesuai.' });
      return;
    }
    res.json({ token: signAdminToken('admin') });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/verify', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ valid: true });
  });

  app.get('/api/admin/pelanggan', requireAdminAuth, async (_req: Request, res: Response) => {
    try {
      const data = await listPelanggan();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Gagal memuat data pelanggan.' });
    }
  });

  app.delete('/api/admin/pelanggan/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID pelanggan tidak valid.' });
        return;
      }
      await deletePelanggan(id);
      broadcast('pelanggan:updated');
      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus pelanggan.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/admin/menu', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const { nama_menu, harga, stok, id_kategori, gambar_url, deskripsi } = req.body as Record<string, unknown>;
      if (typeof nama_menu !== 'string' || !nama_menu.trim()) {
        res.status(400).json({ error: 'Nama menu wajib diisi.' });
        return;
      }
      const numHarga = Number(harga);
      const numStok = Math.floor(Number(stok));
      const numKat = Number(id_kategori);
      if (!Number.isFinite(numHarga) || numHarga < 0 || !Number.isFinite(numStok) || numStok < 0 || !Number.isInteger(numKat)) {
        res.status(400).json({ error: 'Harga, stok, dan kategori harus valid.' });
        return;
      }
      const created = await createMenu({
        nama_menu: nama_menu.trim(),
        harga: numHarga,
        stok: numStok,
        id_kategori: numKat,
        gambar_url: typeof gambar_url === 'string' && gambar_url.trim() ? gambar_url.trim() : null,
        deskripsi: typeof deskripsi === 'string' && deskripsi.trim() ? deskripsi.trim() : null,
      });
      broadcast('menu:updated', created);
      res.status(201).json(created);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menambahkan menu.';
      res.status(400).json({ error: message });
    }
  });

  app.patch('/api/admin/menu/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID menu tidak valid.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const patch: Record<string, unknown> = {};
      if (typeof body.nama_menu === 'string' && body.nama_menu.trim()) patch.nama_menu = body.nama_menu.trim();
      if (body.harga !== undefined) {
        const h = Number(body.harga);
        if (!Number.isFinite(h) || h < 0) {
          res.status(400).json({ error: 'Harga tidak valid.' });
          return;
        }
        patch.harga = h;
      }
      if (body.stok !== undefined) {
        const s = Math.floor(Number(body.stok));
        if (!Number.isFinite(s) || s < 0) {
          res.status(400).json({ error: 'Stok tidak boleh negatif.' });
          return;
        }
        patch.stok = s;
      }
      if (body.id_kategori !== undefined) {
        const k = Number(body.id_kategori);
        if (!Number.isInteger(k)) {
          res.status(400).json({ error: 'Kategori tidak valid.' });
          return;
        }
        patch.id_kategori = k;
      }
      if (typeof body.deskripsi === 'string') patch.deskripsi = body.deskripsi.trim();
      if (typeof body.gambar_url === 'string') patch.gambar_url = body.gambar_url.trim() || null;

      const updated = await updateMenu(id, patch);
      broadcast('menu:updated', updated);
      res.json(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memperbarui menu.';
      res.status(400).json({ error: message });
    }
  });

  app.delete('/api/admin/menu/:id', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID menu tidak valid.' });
        return;
      }
      await deleteMenu(id);
      broadcast('menu:updated', { id_menu: id, deleted: true });
      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus menu.';
      res.status(400).json({ error: message });
    }
  });

  app.patch('/api/admin/pesanan/:id/status', requireAdminAuth, async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const status = req.body?.status as StatusPesanan;
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID pesanan tidak valid.' });
        return;
      }
      if (!['Diproses', 'Selesai', 'Dibatalkan'].includes(status)) {
        res.status(400).json({ error: 'Status pesanan harus Diproses, Selesai, atau Dibatalkan.' });
        return;
      }
      const updated = await updatePesananStatus(id, status);
      broadcast('pesanan:updated', updated);
      if (status === 'Dibatalkan') broadcast('menu:updated');
      res.json(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memperbarui status pesanan.';
      res.status(400).json({ error: message });
    }
  });

  return app;
}
