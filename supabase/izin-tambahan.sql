-- ============================================================================
-- IZIN TAMBAHAN (untuk tugas kuliah / uji coba)
-- Jalankan SETELAH schema.sql. Mengizinkan aplikasi membaca dan menulis data
-- hanya dengan publishable key. JANGAN dipakai untuk toko sungguhan.
-- ============================================================================

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['kategori','menu','pelanggan','pesanan','detail_pesanan','pembayaran']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Akses penuh %1$s" ON public.%1$I', t);
    EXECUTE format('CREATE POLICY "Akses penuh %1$s" ON public.%1$I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;
