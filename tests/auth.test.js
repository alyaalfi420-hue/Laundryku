'use strict';

const assert = require('assert');
const http = require('http');

process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-only-ephemeral-secret-for-unit-suite';

const { createServer, hashPassword, verifyPassword, signToken } = require('../server');

function createMockDb() {
  const staff = [
    {
      id: 'staf-admin',
      name: 'Admin Test',
      email: 'admin@test.local',
      phone: '0811111111',
      role: 'admin',
      roleLabel: 'Administrator',
      status: 'active',
      passwordHash: hashPassword('StrongAdmin#2026')
    },
    {
      id: 'staf-kasir',
      name: 'Kasir Test',
      email: 'kasir@test.local',
      phone: '0822222222',
      role: 'kasir',
      roleLabel: 'Kasir Outlet',
      status: 'active',
      passwordHash: hashPassword('StrongKasir#2026')
    },
    {
      id: 'staf-kurir',
      name: 'Kurir Test',
      email: 'kurir@test.local',
      phone: '0833333333',
      role: 'kurir',
      roleLabel: 'Kurir',
      status: 'active',
      passwordHash: hashPassword('StrongKurir#2026')
    },
    {
      id: 'staf-null',
      name: 'Legacy Null Pass',
      email: 'legacy.null@test.local',
      phone: '0844444444',
      role: 'kasir',
      roleLabel: 'Kasir',
      status: 'active',
      passwordHash: null
    },
    {
      id: 'staf-plain',
      name: 'Legacy Plain Pass',
      email: 'legacy.plain@test.local',
      phone: '0855555555',
      role: 'kurir',
      roleLabel: 'Kurir',
      status: 'active',
      passwordHash: 'LegacyPlain#2026'
    }
  ];
  const orders = [];
  const services = [{ id: 'cuci-setrika', name: 'Cuci Setrika', price: 9000, status: 'active' }];
  const vouchers = [{ code: 'DISKON10', discountPercent: 10, status: 'active' }];

  return {
    driver: 'mock',
    async getBootstrap() {
      return {
        orders,
        services,
        vouchers,
        staff: staff.map(({ passwordHash, ...rest }) => rest)
      };
    },
    async getOrders() { return orders; },
    async getOrder(resi) { return orders.find((o) => o.resi === resi) || null; },
    async upsertOrder(o) {
      const idx = orders.findIndex((x) => x.resi === o.resi);
      if (idx >= 0) orders[idx] = o;
      else orders.push(o);
      return o;
    },
    async deleteOrder(resi) {
      const idx = orders.findIndex((x) => x.resi === resi);
      if (idx >= 0) orders.splice(idx, 1);
      return { deleted: true, resi };
    },
    async getServices() { return services; },
    async upsertService(s) { services.push(s); return s; },
    async getVouchers() { return vouchers; },
    async upsertVoucher(v) { vouchers.push(v); return v; },
    async getStaff() { return staff.map(({ passwordHash, ...rest }) => rest); },
    async getStaffAuthByEmail(email) {
      return staff.find((s) => s.email.toLowerCase() === String(email).toLowerCase()) || null;
    },
    async getStaffAuthById(id) {
      return staff.find((s) => s.id === id) || null;
    },
    async updateStaffPassword(id, newHash) {
      const s = staff.find((x) => x.id === id);
      if (!s) return null;
      s.passwordHash = newHash;
      const { passwordHash, ...pub } = s;
      return pub;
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

function request(port, method, path, body, token) {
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
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : {} });
        } catch {
          resolve({ status: res.statusCode, body: raw });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  const mockDb = createMockDb();
  const server = createServer(mockDb);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  let passed = 0;
  async function test(name, fn) {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  }

  try {
    let adminToken = '';
    let kasirToken = '';

    await test('1. Hash scrypt & verifyPassword timingSafeEqual', async () => {
      const h1 = hashPassword('SecretPass123!');
      const h2 = hashPassword('SecretPass123!');
      assert(h1.startsWith('scrypt$'));
      assert.notStrictEqual(h1, h2, 'Salt acak harus menghasilkan hash berbeda');
      assert.strictEqual(verifyPassword('SecretPass123!', h1).valid, true);
      assert.strictEqual(verifyPassword('WrongPass', h1).valid, false);
    });

    await test('2. Login berhasil (Admin & Kasir)', async () => {
      const r1 = await request(port, 'POST', '/api/auth/login', {
        email: 'admin@test.local',
        password: 'StrongAdmin#2026'
      });
      assert.strictEqual(r1.status, 200);
      assert(r1.body.token);
      assert.strictEqual(r1.body.user.role, 'admin');
      adminToken = r1.body.token;

      const r2 = await request(port, 'POST', '/api/auth/login', {
        email: 'kasir@test.local',
        password: 'StrongKasir#2026'
      });
      assert.strictEqual(r2.status, 200);
      assert.strictEqual(r2.body.user.role, 'kasir');
      kasirToken = r2.body.token;
    });

    await test('3. Login gagal jika password salah (401)', async () => {
      const r = await request(port, 'POST', '/api/auth/login', {
        email: 'admin@test.local',
        password: 'SalahPassword!'
      });
      assert.strictEqual(r.status, 401);
    });

    await test('4. Akun lama tanpa password_hash ditolak dengan PASSWORD_RESET_REQUIRED (403)', async () => {
      const r = await request(port, 'POST', '/api/auth/login', {
        email: 'legacy.null@test.local',
        password: 'anypassword'
      });
      assert.strictEqual(r.status, 403);
      assert.strictEqual(r.body.code, 'PASSWORD_RESET_REQUIRED');
    });

    await test('5. Akun plaintext lama otomatis di-upgrade ke scrypt saat login', async () => {
      const r = await request(port, 'POST', '/api/auth/login', {
        email: 'legacy.plain@test.local',
        password: 'LegacyPlain#2026'
      });
      assert.strictEqual(r.status, 200);
      const updated = await mockDb.getStaffAuthByEmail('legacy.plain@test.local');
      assert(updated.passwordHash.startsWith('scrypt$'));
    });

    await test('6. GET /api/auth/me dengan token valid vs tidak valid (401)', async () => {
      const ok = await request(port, 'GET', '/api/auth/me', null, adminToken);
      assert.strictEqual(ok.status, 200);
      assert.strictEqual(ok.body.user.email, 'admin@test.local');

      const bad = await request(port, 'GET', '/api/auth/me', null, 'invalid.token.here');
      assert.strictEqual(bad.status, 401);

      const missing = await request(port, 'GET', '/api/auth/me');
      assert.strictEqual(missing.status, 401);
    });

    await test('7. Token kedaluwarsa ditolak (401 EXPIRED)', async () => {
      const expiredToken = signToken({ id: 'staf-admin', email: 'admin@test.local', name: 'Admin', role: 'admin' }, -10);
      const r = await request(port, 'GET', '/api/auth/me', null, expiredToken);
      assert.strictEqual(r.status, 401);
      assert.strictEqual(r.body.code, 'EXPIRED');
    });

    await test('8. Akses role tidak sesuai ditolak (403 Forbidden)', async () => {
      const r1 = await request(port, 'GET', '/api/staff', null, kasirToken);
      assert.strictEqual(r1.status, 403);

      const r2 = await request(port, 'DELETE', '/api/orders/LK-TEST-001', null, kasirToken);
      assert.strictEqual(r2.status, 403);

      const okAdmin = await request(port, 'GET', '/api/staff', null, adminToken);
      assert.strictEqual(okAdmin.status, 200);
      assert(!('passwordHash' in okAdmin.body[0]), 'passwordHash tidak boleh bocor ke API');
    });

    await test('9. Pelanggan tetap bisa buat pesanan & lacak resi tanpa login', async () => {
      const pubBoot = await request(port, 'GET', '/api/bootstrap');
      assert.strictEqual(pubBoot.status, 200);
      assert.strictEqual(pubBoot.body.staff.length, 0);
      assert.strictEqual(pubBoot.body.orders.length, 0);

      const createRes = await request(port, 'POST', '/api/orders', {
        resi: 'LK-PUB-0001',
        customerName: 'Pelanggan Umum',
        totalPrice: 27000
      });
      assert.strictEqual(createRes.status, 201);

      const trackRes = await request(port, 'GET', '/api/orders/LK-PUB-0001');
      assert.strictEqual(trackRes.status, 200);
      assert.strictEqual(trackRes.body.resi, 'LK-PUB-0001');
    });

    await test('10. Ubah password & Logout mencabut token (401 REVOKED)', async () => {
      const cp = await request(port, 'POST', '/api/auth/change-password', {
        currentPassword: 'StrongKasir#2026',
        newPassword: 'NewKasir#2026!'
      }, kasirToken);
      assert.strictEqual(cp.status, 200);

      const out = await request(port, 'POST', '/api/auth/logout', {}, kasirToken);
      assert.strictEqual(out.status, 200);

      const afterLogout = await request(port, 'GET', '/api/auth/me', null, kasirToken);
      assert.strictEqual(afterLogout.status, 401);
      assert.strictEqual(afterLogout.body.code, 'REVOKED');
    });

    console.log(`\nALL ${passed} TESTS PASSED`);
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});

