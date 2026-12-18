'use strict';

const fs = require('fs');
const path = require('path');

const JSON_DB_PATH = path.join(__dirname, 'laundryku-db.json');

const DEFAULT_DATA = {
  services: [
    {
      id: 'cuci-kering',
      name: 'Cuci Kering',
      price: 7000,
      unit: '/kg',
      desc: 'Cuci higienis, pengeringan mesin, lipat rapi.',
      icon: 'local_laundry_service',
      duration: '24 Jam',
      status: 'active',
      isPopular: false
    },
    {
      id: 'cuci-setrika',
      name: 'Cuci Setrika',
      price: 9000,
      unit: '/kg',
      desc: 'Cuci, pewangi premium, setrika uap anti kusut.',
      icon: 'iron',
      duration: '24 Jam',
      status: 'active',
      isPopular: true
    },
    {
      id: 'setrika-aja',
      name: 'Setrika Aja',
      price: 6000,
      unit: '/kg',
      desc: 'Khusus pakaian kering, setrika uap presisi & hanger/lipat.',
      icon: 'dry_cleaning',
      duration: '12 Jam',
      status: 'active',
      isPopular: false
    }
  ],
  vouchers: [
    {
      code: 'BERSIHHEMAT10',
      discountPercent: 10,
      maxDiscount: 20000,
      type: 'percent',
      desc: 'Diskon 10% s.d. Rp 20.000 untuk paket Cuci Setrika',
      status: 'active'
    },
    {
      code: 'DISKON10',
      discountPercent: 10,
      maxDiscount: 20000,
      type: 'percent',
      desc: 'Diskon 10% s.d. Rp 20.000 untuk semua layanan',
      status: 'active'
    },
    {
      code: 'LAUNDRYHEMAT',
      discountFixed: 5000,
      type: 'fixed',
      desc: 'Potongan langsung Rp 5.000 untuk minimal order 5kg',
      status: 'active'
    }
  ],
  staff: [
    {
      id: 'staf-1',
      name: 'Budi Santoso',
      email: 'admin@laundryku.co.id',
      phone: '0812-3456-7890',
      role: 'admin',
      roleLabel: 'Administrator Outlet',
      status: 'active',
      joined: '12 Jan 2024'
    },
    {
      id: 'staf-2',
      name: 'Melati Indah',
      email: 'kasir1@laundryku.co.id',
      phone: '0813-7788-9900',
      role: 'kasir',
      roleLabel: 'Kasir Utama',
      status: 'active',
      joined: '01 Feb 2024'
    },
    {
      id: 'staf-3',
      name: 'Rian Pratama',
      email: 'kurir.rian@laundryku.co.id',
      phone: '+62 882-7416-4489',
      role: 'kurir',
      roleLabel: 'Kurir Wilayah 1',
      status: 'active',
      vehicle: 'Honda Vario B 4910 SKS',
      joined: '15 Mar 2024'
    },
    {
      id: 'staf-4',
      name: 'Deni Saputra',
      email: 'kurir.deni@laundryku.co.id',
      phone: '0819-1122-3344',
      role: 'kurir',
      roleLabel: 'Kurir Wilayah 2',
      status: 'active',
      vehicle: 'Honda Scoopy B 3122 TGG',
      joined: '10 Apr 2024'
    }
  ],
  orders: []
};

function cleanResi(code) {
  if (!code) return '';
  let res = String(code).trim().toUpperCase();
  if (res.startsWith('#')) res = res.substring(1);
  return res;
}

function mapOrderRow(row, timelines = []) {
  const total = Number(row.total_price || 0);
  const estWeight = Number(row.est_weight || 3);
  const actualWeight = row.actual_weight !== null && row.actual_weight !== undefined
    ? Number(row.actual_weight)
    : null;
  const discount = Number(row.discount || 0);

  return {
    resi: row.resi,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    phone: row.customer_phone,
    address: row.address,
    serviceId: row.service_id,
    serviceName: row.service_name,
    pricePerKg: Number(row.price_per_kg || 9000),
    estWeight,
    estimatedWeight: estWeight,
    actualWeight,
    weight: actualWeight ?? estWeight,
    deliveryType: row.delivery_type,
    deliveryFee: Number(row.delivery_fee || 0),
    voucherCode: row.voucher_code || '',
    discount,
    voucherDiscount: discount,
    totalPrice: total,
    totalAmount: total,
    finalAmount: total,
    estimatedTotal: total,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    courier: row.courier_name,
    courierPhone: row.courier_phone || '+62 882-7416-4489',
    courierVehicle: row.courier_vehicle || '',
    notes: row.notes || '-',
    stage: Number(row.stage || 1),
    status: row.status,
    createdAt: row.created_at_label || '',
    timeline: timelines.map((t) => ({
      stage: Number(t.stage),
      title: t.title,
      time: t.time_label,
      done: Boolean(t.done)
    }))
  };
}

function createJsonAdapter() {
  function readStore() {
    if (!fs.existsSync(JSON_DB_PATH)) {
      fs.writeFileSync(JSON_DB_PATH, JSON.stringify(DEFAULT_DATA, null, 2), 'utf8');
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(JSON_DB_PATH, 'utf8'));
      return {
        services: Array.isArray(parsed.services) ? parsed.services : DEFAULT_DATA.services,
        vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : DEFAULT_DATA.vouchers,
        staff: Array.isArray(parsed.staff) ? parsed.staff : DEFAULT_DATA.staff,
        orders: Array.isArray(parsed.orders) ? parsed.orders : []
      };
    } catch {
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  }

  function writeStore(data) {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
  }

  return {
    driver: 'json',
    async getBootstrap() {
      return readStore();
    },
    async getOrders() {
      return readStore().orders;
    },
    async getOrder(resi) {
      const q = cleanResi(resi);
      return readStore().orders.find((o) => cleanResi(o.resi) === q) || null;
    },
    async upsertOrder(order) {
      const store = readStore();
      const q = cleanResi(order.resi);
      const idx = store.orders.findIndex((o) => cleanResi(o.resi) === q);
      if (idx !== -1) {
        store.orders[idx] = { ...store.orders[idx], ...order };
      } else {
        store.orders.unshift(order);
      }
      writeStore(store);
      return store.orders.find((o) => cleanResi(o.resi) === q);
    },
    async deleteOrder(resi) {
      const store = readStore();
      const q = cleanResi(resi);
      store.orders = store.orders.filter((o) => cleanResi(o.resi) !== q);
      writeStore(store);
      return { deleted: true, resi: q };
    },
    async getServices() {
      return readStore().services;
    },
    async upsertService(service) {
      const store = readStore();
      const idx = store.services.findIndex((s) => s.id === service.id);
      if (idx !== -1) store.services[idx] = service;
      else store.services.push(service);
      writeStore(store);
      return service;
    },
    async getVouchers() {
      return readStore().vouchers;
    },
    async upsertVoucher(voucher) {
      const store = readStore();
      const code = String(voucher.code || '').toUpperCase();
      const idx = store.vouchers.findIndex((v) => String(v.code).toUpperCase() === code);
      if (idx !== -1) store.vouchers[idx] = voucher;
      else store.vouchers.unshift(voucher);
      writeStore(store);
      return voucher;
    },
    async getStaff() {
      return readStore().staff.map(({ passwordHash, password_hash, ...rest }) => rest);
    },
    async getStaffAuthByEmail(email) {
      const target = String(email || '').trim().toLowerCase();
      const s = readStore().staff.find((x) => String(x.email || '').trim().toLowerCase() === target);
      if (!s) return null;
      return { ...s, passwordHash: s.passwordHash || s.password_hash || null };
    },
    async getStaffAuthById(id) {
      const s = readStore().staff.find((x) => x.id === id);
      if (!s) return null;
      return { ...s, passwordHash: s.passwordHash || s.password_hash || null };
    },
    async updateStaffPassword(id, passwordHash) {
      const store = readStore();
      const idx = store.staff.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      store.staff[idx].passwordHash = passwordHash;
      writeStore(store);
      const { passwordHash: _ph, password_hash: _ph2, ...pub } = store.staff[idx];
      return pub;
    },
    async upsertStaff(member) {
      const store = readStore();
      const idx = store.staff.findIndex((s) => s.id === member.id || s.email === member.email);
      const existing = idx !== -1 ? store.staff[idx] : {};
      const next = {
        ...existing,
        ...member,
        passwordHash: member.passwordHash || existing.passwordHash || existing.password_hash || null
      };
      if (idx !== -1) store.staff[idx] = next;
      else store.staff.push(next);
      writeStore(store);
      const { passwordHash, password_hash, ...pub } = next;
      return pub;
    }
  };
}

function createMysqlAdapter() {
  const mysql = require('mysql2/promise');
  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'laundryku_db',
    waitForConnections: true,
    connectionLimit: 10
  });

  async function getOrders() {
    const [rows] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    const [timelineRows] = await pool.query('SELECT * FROM order_timelines ORDER BY stage ASC');
    const byResi = new Map();
    for (const t of timelineRows) {
      if (!byResi.has(t.order_resi)) byResi.set(t.order_resi, []);
      byResi.get(t.order_resi).push(t);
    }
    return rows.map((r) => mapOrderRow(r, byResi.get(r.resi) || []));
  }

  async function getServices() {
    const [rows] = await pool.query('SELECT * FROM services');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      price: Number(r.price),
      unit: r.unit,
      desc: r.description,
      icon: r.icon,
      duration: r.duration,
      status: r.status,
      isPopular: Boolean(r.is_popular)
    }));
  }

  async function getVouchers() {
    const [rows] = await pool.query('SELECT * FROM vouchers');
    return rows.map((r) => ({
      code: r.code,
      discountPercent: r.discount_percent !== null ? Number(r.discount_percent) : undefined,
      discountFixed: r.discount_fixed !== null ? Number(r.discount_fixed) : undefined,
      maxDiscount: r.max_discount !== null ? Number(r.max_discount) : undefined,
      type: r.type,
      desc: r.description,
      status: r.status
    }));
  }

  function mapStaffPublic(r) {
    return {
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      role: r.role,
      roleLabel: r.role_label,
      status: r.status,
      vehicle: r.vehicle || undefined,
      joined: r.joined || undefined,
      hasPassword: Boolean(r.password_hash)
    };
  }

  async function getStaff() {
    const [rows] = await pool.query('SELECT * FROM staff');
    return rows.map(mapStaffPublic);
  }

  async function getStaffAuthByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM staff WHERE LOWER(email) = LOWER(?) LIMIT 1', [String(email || '').trim()]);
    if (!rows.length) return null;
    const r = rows[0];
    return { ...mapStaffPublic(r), passwordHash: r.password_hash || null };
  }

  async function getStaffAuthById(id) {
    const [rows] = await pool.query('SELECT * FROM staff WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) return null;
    const r = rows[0];
    return { ...mapStaffPublic(r), passwordHash: r.password_hash || null };
  }

  async function updateStaffPassword(id, passwordHash) {
    await pool.query('UPDATE staff SET password_hash = ? WHERE id = ?', [passwordHash, id]);
    return getStaffAuthById(id).then((s) => {
      if (!s) return null;
      const { passwordHash: _ph, ...pub } = s;
      return pub;
    });
  }

  return {
    driver: 'mysql',
    async getBootstrap() {
      const [orders, services, vouchers, staff] = await Promise.all([
        getOrders(),
        getServices(),
        getVouchers(),
        getStaff()
      ]);
      return { orders, services, vouchers, staff };
    },
    getOrders,
    async getOrder(resi) {
      const q = cleanResi(resi);
      const [rows] = await pool.query('SELECT * FROM orders WHERE resi = ? LIMIT 1', [q]);
      if (!rows.length) return null;
      const [timelines] = await pool.query(
        'SELECT * FROM order_timelines WHERE order_resi = ? ORDER BY stage ASC',
        [q]
      );
      return mapOrderRow(rows[0], timelines);
    },
    async upsertOrder(order) {
      const resi = cleanResi(order.resi);
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.query(
          `INSERT INTO orders (
            resi, customer_name, customer_phone, address, service_id, service_name,
            price_per_kg, est_weight, actual_weight, delivery_type, delivery_fee,
            voucher_code, discount, total_price, payment_method, payment_status,
            courier_name, courier_phone, courier_vehicle, notes, stage, status, created_at_label
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
            customer_name = VALUES(customer_name),
            customer_phone = VALUES(customer_phone),
            address = VALUES(address),
            service_id = VALUES(service_id),
            service_name = VALUES(service_name),
            price_per_kg = VALUES(price_per_kg),
            est_weight = VALUES(est_weight),
            actual_weight = VALUES(actual_weight),
            delivery_type = VALUES(delivery_type),
            delivery_fee = VALUES(delivery_fee),
            voucher_code = VALUES(voucher_code),
            discount = VALUES(discount),
            total_price = VALUES(total_price),
            payment_method = VALUES(payment_method),
            payment_status = VALUES(payment_status),
            courier_name = VALUES(courier_name),
            courier_phone = VALUES(courier_phone),
            courier_vehicle = VALUES(courier_vehicle),
            notes = VALUES(notes),
            stage = VALUES(stage),
            status = VALUES(status)`,
          [
            resi,
            order.customerName || 'Pelanggan',
            order.customerPhone || order.phone || '',
            order.address || '',
            order.serviceId || null,
            order.serviceName || 'Cuci Setrika',
            Number(order.pricePerKg || 9000),
            Number(order.estWeight || order.estimatedWeight || 3),
            order.actualWeight !== null && order.actualWeight !== undefined ? Number(order.actualWeight) : null,
            order.deliveryType || 'Kurir Antar-Jemput',
            Number(order.deliveryFee || 0),
            order.voucherCode || null,
            Number(order.discount || order.voucherDiscount || 0),
            Number(order.totalPrice || order.finalAmount || order.totalAmount || 0),
            order.paymentMethod || 'QRIS Midtrans',
            order.paymentStatus || 'Menunggu Pembayaran',
            order.courier || '-',
            order.courierPhone || null,
            order.courierVehicle || null,
            order.notes || '-',
            Number(order.stage || 1),
            order.status || 'Menunggu Jemput',
            order.createdAt || ''
          ]
        );

        if (Array.isArray(order.timeline)) {
          for (const t of order.timeline) {
            await conn.query(
              `INSERT INTO order_timelines (order_resi, stage, title, time_label, done)
               VALUES (?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE
                 title = VALUES(title),
                 time_label = VALUES(time_label),
                 done = VALUES(done)`,
              [resi, Number(t.stage), t.title || '', t.time || '-', Boolean(t.done)]
            );
          }
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
      return this.getOrder(resi);
    },
    async deleteOrder(resi) {
      const q = cleanResi(resi);
      await pool.query('DELETE FROM orders WHERE resi = ?', [q]);
      return { deleted: true, resi: q };
    },
    getServices,
    async upsertService(s) {
      await pool.query(
        `INSERT INTO services (id, name, price, unit, description, icon, duration, status, is_popular)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name), price = VALUES(price), unit = VALUES(unit),
           description = VALUES(description), icon = VALUES(icon),
           duration = VALUES(duration), status = VALUES(status), is_popular = VALUES(is_popular)`,
        [s.id, s.name, Number(s.price || 0), s.unit || '/kg', s.desc || '', s.icon || 'local_laundry_service', s.duration || '24 Jam', s.status || 'active', Boolean(s.isPopular)]
      );
      return s;
    },
    getVouchers,
    async upsertVoucher(v) {
      await pool.query(
        `INSERT INTO vouchers (code, discount_percent, discount_fixed, max_discount, type, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           discount_percent = VALUES(discount_percent), discount_fixed = VALUES(discount_fixed),
           max_discount = VALUES(max_discount), type = VALUES(type),
           description = VALUES(description), status = VALUES(status)`,
        [String(v.code).toUpperCase(), v.discountPercent ?? null, v.discountFixed ?? null, v.maxDiscount ?? null, v.type || 'percent', v.desc || '', v.status || 'active']
      );
      return v;
    },
    getStaff,
    getStaffAuthByEmail,
    getStaffAuthById,
    updateStaffPassword,
    async upsertStaff(m) {
      await pool.query(
        `INSERT INTO staff (id, name, email, phone, password_hash, role, role_label, status, vehicle, joined)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name), email = VALUES(email), phone = VALUES(phone),
           password_hash = COALESCE(VALUES(password_hash), password_hash),
           role = VALUES(role), role_label = VALUES(role_label),
           status = VALUES(status), vehicle = VALUES(vehicle), joined = VALUES(joined)`,
        [m.id, m.name, m.email, m.phone, m.passwordHash || null, m.role, m.roleLabel, m.status || 'active', m.vehicle || null, m.joined || null]
      );
      const { passwordHash, ...pub } = m;
      return pub;
    }
  };
}

function createPostgresAdapter() {
  const { Pool } = require('pg');
  const pool = new Pool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'laundryku_db'
  });

  async function getOrders() {
    const { rows } = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    const { rows: timelineRows } = await pool.query('SELECT * FROM order_timelines ORDER BY stage ASC');
    const byResi = new Map();
    for (const t of timelineRows) {
      if (!byResi.has(t.order_resi)) byResi.set(t.order_resi, []);
      byResi.get(t.order_resi).push(t);
    }
    return rows.map((r) => mapOrderRow(r, byResi.get(r.resi) || []));
  }

  async function getServices() {
    const { rows } = await pool.query('SELECT * FROM services');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      price: Number(r.price),
      unit: r.unit,
      desc: r.description,
      icon: r.icon,
      duration: r.duration,
      status: r.status,
      isPopular: Boolean(r.is_popular)
    }));
  }

  async function getVouchers() {
    const { rows } = await pool.query('SELECT * FROM vouchers');
    return rows.map((r) => ({
      code: r.code,
      discountPercent: r.discount_percent !== null ? Number(r.discount_percent) : undefined,
      discountFixed: r.discount_fixed !== null ? Number(r.discount_fixed) : undefined,
      maxDiscount: r.max_discount !== null ? Number(r.max_discount) : undefined,
      type: r.type,
      desc: r.description,
      status: r.status
    }));
  }

  function mapStaffPublic(r) {
    return {
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      role: r.role,
      roleLabel: r.role_label,
      status: r.status,
      vehicle: r.vehicle || undefined,
      joined: r.joined || undefined,
      hasPassword: Boolean(r.password_hash)
    };
  }

  async function getStaff() {
    const { rows } = await pool.query('SELECT * FROM staff');
    return rows.map(mapStaffPublic);
  }

  async function getStaffAuthByEmail(email) {
    const { rows } = await pool.query('SELECT * FROM staff WHERE LOWER(email) = LOWER($1) LIMIT 1', [String(email || '').trim()]);
    if (!rows.length) return null;
    const r = rows[0];
    return { ...mapStaffPublic(r), passwordHash: r.password_hash || null };
  }

  async function getStaffAuthById(id) {
    const { rows } = await pool.query('SELECT * FROM staff WHERE id = $1 LIMIT 1', [id]);
    if (!rows.length) return null;
    const r = rows[0];
    return { ...mapStaffPublic(r), passwordHash: r.password_hash || null };
  }

  async function updateStaffPassword(id, passwordHash) {
    await pool.query('UPDATE staff SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, id]);
    const s = await getStaffAuthById(id);
    if (!s) return null;
    const { passwordHash: _ph, ...pub } = s;
    return pub;
  }

  return {
    driver: 'postgres',
    async getBootstrap() {
      const [orders, services, vouchers, staff] = await Promise.all([
        getOrders(),
        getServices(),
        getVouchers(),
        getStaff()
      ]);
      return { orders, services, vouchers, staff };
    },
    getOrders,
    async getOrder(resi) {
      const q = cleanResi(resi);
      const { rows } = await pool.query('SELECT * FROM orders WHERE resi = $1 LIMIT 1', [q]);
      if (!rows.length) return null;
      const { rows: timelines } = await pool.query(
        'SELECT * FROM order_timelines WHERE order_resi = $1 ORDER BY stage ASC',
        [q]
      );
      return mapOrderRow(rows[0], timelines);
    },
    async upsertOrder(order) {
      const resi = cleanResi(order.resi);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO orders (
            resi, customer_name, customer_phone, address, service_id, service_name,
            price_per_kg, est_weight, actual_weight, delivery_type, delivery_fee,
            voucher_code, discount, total_price, payment_method, payment_status,
            courier_name, courier_phone, courier_vehicle, notes, stage, status, created_at_label
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
          ON CONFLICT (resi) DO UPDATE SET
            customer_name = EXCLUDED.customer_name,
            customer_phone = EXCLUDED.customer_phone,
            address = EXCLUDED.address,
            service_id = EXCLUDED.service_id,
            service_name = EXCLUDED.service_name,
            price_per_kg = EXCLUDED.price_per_kg,
            est_weight = EXCLUDED.est_weight,
            actual_weight = EXCLUDED.actual_weight,
            delivery_type = EXCLUDED.delivery_type,
            delivery_fee = EXCLUDED.delivery_fee,
            voucher_code = EXCLUDED.voucher_code,
            discount = EXCLUDED.discount,
            total_price = EXCLUDED.total_price,
            payment_method = EXCLUDED.payment_method,
            payment_status = EXCLUDED.payment_status,
            courier_name = EXCLUDED.courier_name,
            courier_phone = EXCLUDED.courier_phone,
            courier_vehicle = EXCLUDED.courier_vehicle,
            notes = EXCLUDED.notes,
            stage = EXCLUDED.stage,
            status = EXCLUDED.status,
            updated_at = NOW()`,
          [
            resi,
            order.customerName || 'Pelanggan',
            order.customerPhone || order.phone || '',
            order.address || '',
            order.serviceId || null,
            order.serviceName || 'Cuci Setrika',
            Number(order.pricePerKg || 9000),
            Number(order.estWeight || order.estimatedWeight || 3),
            order.actualWeight !== null && order.actualWeight !== undefined ? Number(order.actualWeight) : null,
            order.deliveryType || 'Kurir Antar-Jemput',
            Number(order.deliveryFee || 0),
            order.voucherCode || null,
            Number(order.discount || order.voucherDiscount || 0),
            Number(order.totalPrice || order.finalAmount || order.totalAmount || 0),
            order.paymentMethod || 'QRIS Midtrans',
            order.paymentStatus || 'Menunggu Pembayaran',
            order.courier || '-',
            order.courierPhone || null,
            order.courierVehicle || null,
            order.notes || '-',
            Number(order.stage || 1),
            order.status || 'Menunggu Jemput',
            order.createdAt || ''
          ]
        );
        if (Array.isArray(order.timeline)) {
          for (const t of order.timeline) {
            await client.query(
              `INSERT INTO order_timelines (order_resi, stage, title, time_label, done)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (order_resi, stage) DO UPDATE SET
                 title = EXCLUDED.title,
                 time_label = EXCLUDED.time_label,
                 done = EXCLUDED.done`,
              [resi, Number(t.stage), t.title || '', t.time || '-', Boolean(t.done)]
            );
          }
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
      return this.getOrder(resi);
    },
    async deleteOrder(resi) {
      const q = cleanResi(resi);
      await pool.query('DELETE FROM orders WHERE resi = $1', [q]);
      return { deleted: true, resi: q };
    },
    getServices,
    async upsertService(s) {
      await pool.query(
        `INSERT INTO services (id, name, price, unit, description, icon, duration, status, is_popular)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, price = EXCLUDED.price, unit = EXCLUDED.unit,
           description = EXCLUDED.description, icon = EXCLUDED.icon,
           duration = EXCLUDED.duration, status = EXCLUDED.status,
           is_popular = EXCLUDED.is_popular, updated_at = NOW()`,
        [s.id, s.name, Number(s.price || 0), s.unit || '/kg', s.desc || '', s.icon || 'local_laundry_service', s.duration || '24 Jam', s.status || 'active', Boolean(s.isPopular)]
      );
      return s;
    },
    getVouchers,
    async upsertVoucher(v) {
      await pool.query(
        `INSERT INTO vouchers (code, discount_percent, discount_fixed, max_discount, type, description, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (code) DO UPDATE SET
           discount_percent = EXCLUDED.discount_percent, discount_fixed = EXCLUDED.discount_fixed,
           max_discount = EXCLUDED.max_discount, type = EXCLUDED.type,
           description = EXCLUDED.description, status = EXCLUDED.status, updated_at = NOW()`,
        [String(v.code).toUpperCase(), v.discountPercent ?? null, v.discountFixed ?? null, v.maxDiscount ?? null, v.type || 'percent', v.desc || '', v.status || 'active']
      );
      return v;
    },
    getStaff,
    getStaffAuthByEmail,
    getStaffAuthById,
    updateStaffPassword,
    async upsertStaff(m) {
      await pool.query(
        `INSERT INTO staff (id, name, email, phone, password_hash, role, role_label, status, vehicle, joined)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name, email = EXCLUDED.email, phone = EXCLUDED.phone,
           password_hash = COALESCE(EXCLUDED.password_hash, staff.password_hash),
           role = EXCLUDED.role, role_label = EXCLUDED.role_label,
           status = EXCLUDED.status, vehicle = EXCLUDED.vehicle,
           joined = EXCLUDED.joined, updated_at = NOW()`,
        [m.id, m.name, m.email, m.phone, m.passwordHash || null, m.role, m.roleLabel, m.status || 'active', m.vehicle || null, m.joined || null]
      );
      const { passwordHash, ...pub } = m;
      return pub;
    }
  };
}

function createDatabaseAdapter() {
  const client = (process.env.DB_CLIENT || 'json').toLowerCase();
  if (client === 'mysql') return createMysqlAdapter();
  if (client === 'postgres' || client === 'postgresql') return createPostgresAdapter();
  return createJsonAdapter();
}

module.exports = { createDatabaseAdapter };

