-- ============================================================
-- LaundryKu Initial Seed Data (MySQL / MariaDB)
-- (Untuk PostgreSQL, hapus baris USE laundryku_db; di bawah)
-- ============================================================

USE laundryku_db;

-- 1. Seed Tahapan Proses Laundry
INSERT INTO stages (id, name, label) VALUES
  (1, 'Menunggu Jemput', '1. Menunggu Penjemputan'),
  (2, 'Diterima di Outlet', '2. Diterima di Outlet & Ditimbang'),
  (3, 'Sedang Dicuci', '3. Sedang Dicuci & Sterilisasi Ozon'),
  (4, 'Pengeringan & Setrika', '4. Pengeringan & Setrika Uap'),
  (5, 'Packing & QC', '5. Quality Control & Packing Rapi'),
  (6, 'Siap Antar', '6. Siap Diantar Kurir'),
  (7, 'Selesai', '7. Selesai (Diterima Pelanggan)');

-- 2. Seed Layanan Laundry
INSERT INTO services (id, name, price, unit, description, icon, duration, status, is_popular) VALUES
  ('cuci-kering', 'Cuci Kering', 7000, '/kg', 'Cuci higienis, pengeringan mesin, lipat rapi.', 'local_laundry_service', '24 Jam', 'active', FALSE),
  ('cuci-setrika', 'Cuci Setrika', 9000, '/kg', 'Cuci, pewangi premium, setrika uap anti kusut.', 'iron', '24 Jam', 'active', TRUE),
  ('setrika-aja', 'Setrika Aja', 6000, '/kg', 'Khusus pakaian kering, setrika uap presisi & hanger/lipat.', 'dry_cleaning', '12 Jam', 'active', FALSE);

-- 3. Seed Voucher Diskon
INSERT INTO vouchers (code, discount_percent, discount_fixed, max_discount, type, description, status) VALUES
  ('BERSIHHEMAT10', 10, NULL, 20000, 'percent', 'Diskon 10% s.d. Rp 20.000 untuk paket Cuci Setrika', 'active'),
  ('DISKON10', 10, NULL, 20000, 'percent', 'Diskon 10% s.d. Rp 20.000 untuk semua layanan', 'active'),
  ('LAUNDRYHEMAT', NULL, 5000, NULL, 'fixed', 'Potongan langsung Rp 5.000 untuk minimal order 5kg', 'active');

-- 4. Seed Staf & Kurir
INSERT INTO staff (id, name, email, phone, role, role_label, status, vehicle, joined) VALUES
  ('staf-1', 'Budi Santoso', 'admin@laundryku.co.id', '0812-3456-7890', 'admin', 'Administrator Outlet', 'active', NULL, '12 Jan 2024'),
  ('staf-2', 'Melati Indah', 'kasir1@laundryku.co.id', '0813-7788-9900', 'kasir', 'Kasir Utama', 'active', NULL, '01 Feb 2024'),
  ('staf-3', 'Rian Pratama', 'kurir.rian@laundryku.co.id', '+62 882-7416-4489', 'kurir', 'Kurir Wilayah 1', 'active', 'Honda Vario B 4910 SKS', '15 Mar 2024'),
  ('staf-4', 'Deni Saputra', 'kurir.deni@laundryku.co.id', '0819-1122-3344', 'kurir', 'Kurir Wilayah 2', 'active', 'Honda Scoopy B 3122 TGG', '10 Apr 2024');
