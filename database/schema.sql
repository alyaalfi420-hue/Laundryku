-- ============================================================
-- LaundryKu Database Schema (MySQL 8.0+ / MariaDB 10.5+)
-- ============================================================

CREATE DATABASE IF NOT EXISTS laundryku_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE laundryku_db;

-- 1. Tabel Tahapan Proses Laundry (Stages)
CREATE TABLE IF NOT EXISTS stages (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  label VARCHAR(150) NOT NULL
) ENGINE=InnoDB;

-- 2. Tabel Layanan Laundry (Services)
CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  price INT UNSIGNED NOT NULL DEFAULT 0,
  unit VARCHAR(20) NOT NULL DEFAULT '/kg',
  description TEXT NULL,
  icon VARCHAR(64) NOT NULL DEFAULT 'local_laundry_service',
  duration VARCHAR(50) NOT NULL DEFAULT '24 Jam',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Tabel Voucher Diskon (Vouchers)
CREATE TABLE IF NOT EXISTS vouchers (
  code VARCHAR(50) NOT NULL PRIMARY KEY,
  discount_percent TINYINT UNSIGNED NULL,
  discount_fixed INT UNSIGNED NULL,
  max_discount INT UNSIGNED NULL,
  type ENUM('percent', 'fixed') NOT NULL DEFAULT 'percent',
  description TEXT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Tabel Staf & Kurir (Staff)
CREATE TABLE IF NOT EXISTS staff (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NULL,
  role ENUM('admin', 'kasir', 'kurir') NOT NULL,
  role_label VARCHAR(100) NOT NULL,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  vehicle VARCHAR(120) NULL,
  joined VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 5. Tabel Pesanan Laundry (Orders)
CREATE TABLE IF NOT EXISTS orders (
  resi VARCHAR(32) NOT NULL PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  service_id VARCHAR(64) NULL,
  service_name VARCHAR(120) NOT NULL,
  price_per_kg INT UNSIGNED NOT NULL DEFAULT 9000,
  est_weight DECIMAL(6, 2) NOT NULL DEFAULT 3.00,
  actual_weight DECIMAL(6, 2) NULL,
  delivery_type VARCHAR(80) NOT NULL DEFAULT 'Kurir Antar-Jemput',
  delivery_fee INT UNSIGNED NOT NULL DEFAULT 5000,
  voucher_code VARCHAR(50) NULL,
  discount INT UNSIGNED NOT NULL DEFAULT 0,
  total_price INT UNSIGNED NOT NULL DEFAULT 0,
  payment_method VARCHAR(60) NOT NULL DEFAULT 'QRIS Midtrans',
  payment_status VARCHAR(60) NOT NULL DEFAULT 'Menunggu Pembayaran',
  courier_name VARCHAR(120) NOT NULL DEFAULT '-',
  courier_phone VARCHAR(30) NULL,
  courier_vehicle VARCHAR(120) NULL,
  notes TEXT NULL,
  stage TINYINT UNSIGNED NOT NULL DEFAULT 1,
  status VARCHAR(100) NOT NULL DEFAULT 'Menunggu Jemput',
  created_at_label VARCHAR(60) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_orders_phone (customer_phone),
  INDEX idx_orders_stage (stage),
  INDEX idx_orders_payment_status (payment_status),
  CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_voucher FOREIGN KEY (voucher_code) REFERENCES vouchers(code) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_orders_stage FOREIGN KEY (stage) REFERENCES stages(id) ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Timeline Progres Pesanan (Order Timelines)
CREATE TABLE IF NOT EXISTS order_timelines (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_resi VARCHAR(32) NOT NULL,
  stage TINYINT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  time_label VARCHAR(60) NOT NULL DEFAULT '-',
  done BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE KEY uq_order_timeline_stage (order_resi, stage),
  CONSTRAINT fk_timeline_order FOREIGN KEY (order_resi) REFERENCES orders(resi) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 7. Tabel Riwayat Perubahan Status (Order Status History)
CREATE TABLE IF NOT EXISTS order_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_resi VARCHAR(32) NOT NULL,
  stage TINYINT UNSIGNED NOT NULL,
  status_text VARCHAR(120) NOT NULL,
  note TEXT NULL,
  updated_by VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_history_resi (order_resi),
  CONSTRAINT fk_history_order FOREIGN KEY (order_resi) REFERENCES orders(resi) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

