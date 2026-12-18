-- ============================================================
-- LaundryKu Database Schema (PostgreSQL 14+)
-- ============================================================

-- 1. Tabel Tahapan Proses Laundry (Stages)
CREATE TABLE IF NOT EXISTS stages (
  id SMALLINT NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  label VARCHAR(150) NOT NULL
);

-- 2. Tabel Layanan Laundry (Services)
CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  unit VARCHAR(20) NOT NULL DEFAULT '/kg',
  description TEXT,
  icon VARCHAR(64) NOT NULL DEFAULT 'local_laundry_service',
  duration VARCHAR(50) NOT NULL DEFAULT '24 Jam',
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Voucher Diskon (Vouchers)
CREATE TABLE IF NOT EXISTS vouchers (
  code VARCHAR(50) NOT NULL PRIMARY KEY,
  discount_percent SMALLINT,
  discount_fixed INTEGER,
  max_discount INTEGER,
  type VARCHAR(20) NOT NULL DEFAULT 'percent' CHECK (type IN ('percent', 'fixed')),
  description TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Staf & Kurir (Staff)
CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255),
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'kasir', 'kurir')),
  role_label VARCHAR(100) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  vehicle VARCHAR(120),
  joined VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Pesanan Laundry (Orders)
CREATE TABLE IF NOT EXISTS orders (
  resi VARCHAR(32) NOT NULL PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  service_id VARCHAR(64) REFERENCES services(id) ON DELETE SET NULL ON UPDATE CASCADE,
  service_name VARCHAR(120) NOT NULL,
  price_per_kg INTEGER NOT NULL DEFAULT 9000,
  est_weight NUMERIC(6, 2) NOT NULL DEFAULT 3.00,
  actual_weight NUMERIC(6, 2),
  delivery_type VARCHAR(80) NOT NULL DEFAULT 'Kurir Antar-Jemput',
  delivery_fee INTEGER NOT NULL DEFAULT 5000,
  voucher_code VARCHAR(50) REFERENCES vouchers(code) ON DELETE SET NULL ON UPDATE CASCADE,
  discount INTEGER NOT NULL DEFAULT 0,
  total_price INTEGER NOT NULL DEFAULT 0,
  payment_method VARCHAR(60) NOT NULL DEFAULT 'QRIS Midtrans',
  payment_status VARCHAR(60) NOT NULL DEFAULT 'Menunggu Pembayaran',
  courier_name VARCHAR(120) NOT NULL DEFAULT '-',
  courier_phone VARCHAR(30),
  courier_vehicle VARCHAR(120),
  notes TEXT,
  stage SMALLINT NOT NULL DEFAULT 1 REFERENCES stages(id) ON UPDATE CASCADE,
  status VARCHAR(100) NOT NULL DEFAULT 'Menunggu Jemput',
  created_at_label VARCHAR(60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_stage ON orders (stage);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders (payment_status);

-- 6. Tabel Timeline Progres Pesanan (Order Timelines)
CREATE TABLE IF NOT EXISTS order_timelines (
  id BIGSERIAL PRIMARY KEY,
  order_resi VARCHAR(32) NOT NULL REFERENCES orders(resi) ON DELETE CASCADE ON UPDATE CASCADE,
  stage SMALLINT NOT NULL,
  title VARCHAR(150) NOT NULL,
  time_label VARCHAR(60) NOT NULL DEFAULT '-',
  done BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (order_resi, stage)
);

-- 7. Tabel Riwayat Perubahan Status (Order Status History)
CREATE TABLE IF NOT EXISTS order_status_history (
  id BIGSERIAL PRIMARY KEY,
  order_resi VARCHAR(32) NOT NULL REFERENCES orders(resi) ON DELETE CASCADE ON UPDATE CASCADE,
  stage SMALLINT NOT NULL,
  status_text VARCHAR(120) NOT NULL,
  note TEXT,
  updated_by VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_history_resi ON order_status_history (order_resi);

