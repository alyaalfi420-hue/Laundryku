'use strict';

const assert = require('assert');
const http = require('http');

process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-only-ephemeral-secret-for-staff-name';

const { createServer, hashPassword } = require('../server');

function createTestDb() {
  const staff = [
    {
      id: 'staf-1',
      name: 'Budi Santoso',
      email: 'admin@laundryku.co.id',
      phone: '0812-3456-7890',
      role: 'admin',
      roleLabel: 'Administrator Outlet',
      status: 'active',
      joined: '12 Jan 2024',
      passwordHash: hashPassword('AdminPass#2026')
    }
  ];
  const orders = [{ resi: 'LK-001', customerName: 'Pelanggan', totalPrice: 30000 }];
  const services = [{ id: 'cuci-setrika', name: 'Cuci Setrika', price: 9000 }];
  const vouchers = [{ code: 'DISKON10', discountPercent: 10 }];

  return {
    driver: 'mock',
    async getBootstrap() {
      return { orders, services, vouchers, staff: staff.map(({ passwordHash, ...r }) => r) };
    },
    async getOrders() { return orders; },
    async getServices() { return services; },
    async getVouchers() { return vouchers; },
    async getStaff() { return staff.map(({ passwordHash, ...r }) => r); },
    async getStaffAuthByEmail(email) {
      return staff.find((s) => s.email.toLowerCase() === String(email).toLowerCase()) || null;
    },
    async getStaffAuthById(id) {
      return staff.find((s) => s.id === id) || null;
    },
    async upsertStaff(m) {
      const idx = staff.findIndex((s) => s.id === m.id);
      const existing = idx >= 0 ? staff[idx] : {};
      const next = { ...existing, ...m, passwordHash: m.passwordHash || existing.passwordHash || null };
      if (idx >= 0) staff[idx] = next;
      else staff.push(next);
      const { passwordHash, ...pub } = next;
      return pub;
    }
  };
}

function reqJson(port, method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = {};
    if (data) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(data);
    }
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {} }));
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function run() {
  const db = createTestDb();
  const server = createServer(db);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    // 1. Login as Budi Santoso
    const login1 = await reqJson(port, 'POST', '/api/auth/login', {
      email: 'admin@laundryku.co.id',
      password: 'AdminPass#2026'
    });
    assert.strictEqual(login1.status, 200);
    assert.strictEqual(login1.body.user.name, 'Budi Santoso');
    const token1 = login1.body.token;

    // 2. Edit name to Budi Hartono via PUT /api/staff/staf-1
    const upd = await reqJson(port, 'PUT', '/api/staff/staf-1', {
      id: 'staf-1',
      name: 'Budi Hartono',
      email: 'admin@laundryku.co.id',
      phone: '0812-3456-7890',
      role: 'admin',
      roleLabel: 'Administrator Outlet',
      status: 'active',
      joined: '12 Jan 2024'
    }, token1);
    assert.strictEqual(upd.status, 200);
    assert.strictEqual(upd.body.name, 'Budi Hartono');

    // 3. Verify GET /api/staff & GET /api/auth/me & GET /api/bootstrap reflect new name
    const staffList = await reqJson(port, 'GET', '/api/staff', null, token1);
    assert.strictEqual(staffList.body[0].name, 'Budi Hartono');
    assert.strictEqual(staffList.body[0].phone, '0812-3456-7890');
    assert.strictEqual(staffList.body[0].role, 'admin');

    const me = await reqJson(port, 'GET', '/api/auth/me', null, token1);
    assert.strictEqual(me.body.user.name, 'Budi Hartono');

    const boot = await reqJson(port, 'GET', '/api/bootstrap', null, token1);
    assert.strictEqual(boot.body.staff[0].name, 'Budi Hartono');
    assert.strictEqual(boot.body.orders.length, 1);
    assert.strictEqual(boot.body.services.length, 1);
    assert.strictEqual(boot.body.vouchers.length, 1);

    // 4. Logout and login again -> new name persists
    const out = await reqJson(port, 'POST', '/api/auth/logout', {}, token1);
    assert.strictEqual(out.status, 200);

    const login2 = await reqJson(port, 'POST', '/api/auth/login', {
      email: 'admin@laundryku.co.id',
      password: 'AdminPass#2026'
    });
    assert.strictEqual(login2.status, 200);
    assert.strictEqual(login2.body.user.name, 'Budi Hartono');

    console.log('STAFF NAME UPDATE E2E TEST PASSED');
  } finally {
    server.close();
  }
}

run().catch((e) => {
  console.error('FAILED:', e);
  process.exit(1);
});

