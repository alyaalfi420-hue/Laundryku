'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createDatabaseAdapter } = require('./database/db');

// Load .env manually if present (zero external dependencies)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = __dirname;
const TOKEN_TTL_SECONDS = Number(process.env.TOKEN_TTL_SECONDS || 28800); // 8 hours default
const AUTH_SECRET = process.env.AUTH_SECRET || (() => {
  console.warn('[SECURITY] AUTH_SECRET belum disetel di .env; menggunakan secret sementara untuk sesi proses ini.');
  return crypto.randomBytes(32).toString('hex');
})();

// In-memory token revocation list (jti -> expSec)
const revokedTokens = new Map();
function pruneRevokedTokens() {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= nowSec) revokedTokens.delete(jti);
  }
}

// ---- Password Hashing (crypto.scrypt + random salt + timingSafeEqual) ----
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plain, stored) {
  if (!stored || typeof stored !== 'string') {
    return { valid: false, resetRequired: true };
  }
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { valid: false };
    const [, salt, hashHex] = parts;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(String(plain), salt, 64);
    if (expected.length !== actual.length) return { valid: false };
    return { valid: crypto.timingSafeEqual(expected, actual), needsRehash: false };
  }
  // Legacy plaintext migration support: verify safely, then flag for automatic scrypt upgrade
  const a = Buffer.from(String(plain), 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return { valid: false };
  const ok = crypto.timingSafeEqual(a, b);
  return { valid: ok, needsRehash: ok };
}

// ---- Signed Token (HMAC-SHA256) ----
function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signToken(user, ttlSeconds = TOKEN_TTL_SECONDS) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(JSON.stringify({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    roleLabel: user.roleLabel || user.role,
    jti: crypto.randomUUID(),
    iat: nowSec,
    exp: nowSec + ttlSeconds
  }));
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return { valid: false, reason: 'missing' };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'malformed' };
  const [header, payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(`${header}.${payload}`).digest();
  let actualSig;
  try {
    actualSig = Buffer.from(sig, 'base64url');
  } catch {
    return { valid: false, reason: 'invalid_encoding' };
  }
  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }
  let claims;
  try {
    claims = JSON.parse(base64UrlDecode(payload));
  } catch {
    return { valid: false, reason: 'invalid_payload' };
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (!claims.exp || claims.exp <= nowSec) {
    return { valid: false, reason: 'expired' };
  }
  pruneRevokedTokens();
  if (claims.jti && revokedTokens.has(claims.jti)) {
    return { valid: false, reason: 'revoked' };
  }
  return { valid: true, claims };
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || req.headers.Authorization || '';
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function createServer(dbInstance) {
  const db = dbInstance || createDatabaseAdapter();

  function requireAuth(req, res) {
    const token = extractBearerToken(req);
    const result = verifyToken(token);
    if (!result.valid) {
      const msg = result.reason === 'expired'
        ? 'Sesi telah kedaluwarsa. Silakan login kembali.'
        : result.reason === 'revoked'
        ? 'Sesi telah dicabut (logout). Silakan login kembali.'
        : 'Autentikasi diperlukan. Token tidak valid atau tidak ditemukan.';
      sendJson(res, 401, { error: msg, code: result.reason.toUpperCase() });
      return null;
    }
    return result.claims;
  }

  function requireRole(user, allowedRoles, res) {
    if (!user || !allowedRoles.includes(user.role)) {
      sendJson(res, 403, { error: 'Akses ditolak. Peran Anda tidak memiliki izin untuk tindakan ini.' });
      return false;
    }
    return true;
  }

  async function handleApi(req, res, pathname) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      });
      return res.end();
    }

    try {
      // ---- Public Health ----
      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, driver: db.driver });
      }

      // ---- Auth Endpoints ----
      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email || body.username || '').trim();
        const password = String(body.password || '');
        if (!email || !password) {
          return sendJson(res, 400, { error: 'Email dan kata sandi wajib diisi.' });
        }

        const staff = await db.getStaffAuthByEmail(email);
        if (!staff) {
          return sendJson(res, 401, { error: 'Email atau kata sandi tidak valid.' });
        }
        if (staff.status && staff.status !== 'active') {
          return sendJson(res, 403, { error: 'Akun staf sedang dinonaktifkan. Hubungi Administrator.' });
        }

        const check = verifyPassword(password, staff.passwordHash);
        if (check.resetRequired) {
          return sendJson(res, 403, {
            error: 'Kata sandi akun belum diatur atau perlu direset oleh Administrator sebelum login.',
            code: 'PASSWORD_RESET_REQUIRED'
          });
        }
        if (!check.valid) {
          return sendJson(res, 401, { error: 'Email atau kata sandi tidak valid.' });
        }

        if (check.needsRehash) {
          await db.updateStaffPassword(staff.id, hashPassword(password));
        }

        const token = signToken(staff);
        return sendJson(res, 200, {
          token,
          expiresIn: TOKEN_TTL_SECONDS,
          user: {
            id: staff.id,
            name: staff.name,
            email: staff.email,
            role: staff.role,
            roleLabel: staff.roleLabel || staff.role
          }
        });
      }

      if (pathname === '/api/auth/me' && req.method === 'GET') {
        const claims = requireAuth(req, res);
        if (!claims) return;
        const staff = await db.getStaffAuthById(claims.sub);
        if (!staff || staff.status !== 'active') {
          return sendJson(res, 401, { error: 'Akun staf tidak aktif atau tidak ditemukan.' });
        }
        return sendJson(res, 200, {
          user: {
            id: staff.id,
            name: staff.name,
            email: staff.email,
            role: staff.role,
            roleLabel: staff.roleLabel || staff.role
          }
        });
      }

      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        const claims = requireAuth(req, res);
        if (!claims) return;
        if (claims.jti) {
          revokedTokens.set(claims.jti, claims.exp || (Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS));
        }
        return sendJson(res, 200, { ok: true, message: 'Logout berhasil. Token telah dicabut.' });
      }

      if (pathname === '/api/auth/change-password' && req.method === 'POST') {
        const claims = requireAuth(req, res);
        if (!claims) return;
        const body = await readBody(req);
        const currentPassword = String(body.currentPassword || '');
        const newPassword = String(body.newPassword || '');
        if (!currentPassword || newPassword.length < 8) {
          return sendJson(res, 400, { error: 'Kata sandi lama wajib diisi dan kata sandi baru minimal 8 karakter.' });
        }
        const staff = await db.getStaffAuthById(claims.sub);
        if (!staff) return sendJson(res, 404, { error: 'Akun tidak ditemukan.' });
        const check = verifyPassword(currentPassword, staff.passwordHash);
        if (!check.valid) {
          return sendJson(res, 401, { error: 'Kata sandi saat ini tidak sesuai.' });
        }
        await db.updateStaffPassword(staff.id, hashPassword(newPassword));
        return sendJson(res, 200, { ok: true, message: 'Kata sandi berhasil diperbarui.' });
      }

      // ---- Bootstrap (Public returns catalog only; Authenticated staff gets full operational data) ----
      if (pathname === '/api/bootstrap' && req.method === 'GET') {
        const token = extractBearerToken(req);
        const auth = token ? verifyToken(token) : { valid: false };
        if (auth.valid) {
          const data = await db.getBootstrap();
          return sendJson(res, 200, data);
        }
        const [services, vouchers] = await Promise.all([db.getServices(), db.getVouchers()]);
        return sendJson(res, 200, { orders: [], services, vouchers, staff: [] });
      }

      // ---- Orders (Customer create & track remain public; Staff list/update/delete protected) ----
      if (pathname === '/api/orders' && req.method === 'GET') {
        const user = requireAuth(req, res);
        if (!user || !requireRole(user, ['admin', 'kasir', 'kurir'], res)) return;
        return sendJson(res, 200, await db.getOrders());
      }

      if (pathname === '/api/orders' && req.method === 'POST') {
        const body = await readBody(req);
        const saved = await db.upsertOrder(body);
        return sendJson(res, 201, saved);
      }

      if (pathname.startsWith('/api/orders/')) {
        const resi = decodeURIComponent(pathname.slice('/api/orders/'.length));
        if (req.method === 'GET') {
          const order = await db.getOrder(resi);
          return order ? sendJson(res, 200, order) : sendJson(res, 404, { error: 'Order not found' });
        }
        if (req.method === 'PUT') {
          const user = requireAuth(req, res);
          if (!user || !requireRole(user, ['admin', 'kasir', 'kurir'], res)) return;
          const body = await readBody(req);
          const saved = await db.upsertOrder({ ...body, resi });
          return sendJson(res, 200, saved);
        }
        if (req.method === 'DELETE') {
          const user = requireAuth(req, res);
          if (!user || !requireRole(user, ['admin'], res)) return;
          return sendJson(res, 200, await db.deleteOrder(resi));
        }
      }

      // ---- Services & Vouchers (GET public for customers; POST admin-only) ----
      if (pathname === '/api/services') {
        if (req.method === 'GET') return sendJson(res, 200, await db.getServices());
        if (req.method === 'POST') {
          const user = requireAuth(req, res);
          if (!user || !requireRole(user, ['admin'], res)) return;
          const body = await readBody(req);
          return sendJson(res, 200, await db.upsertService(body));
        }
      }

      if (pathname === '/api/vouchers') {
        if (req.method === 'GET') return sendJson(res, 200, await db.getVouchers());
        if (req.method === 'POST') {
          const user = requireAuth(req, res);
          if (!user || !requireRole(user, ['admin'], res)) return;
          const body = await readBody(req);
          return sendJson(res, 200, await db.upsertVoucher(body));
        }
      }

      // ---- Staff Management (Admin-only) ----
      if (pathname === '/api/staff') {
        const user = requireAuth(req, res);
        if (!user || !requireRole(user, ['admin'], res)) return;
        if (req.method === 'GET') return sendJson(res, 200, await db.getStaff());
        if (req.method === 'POST') {
          const body = await readBody(req);
          const payload = { ...body };
          if (payload.password && String(payload.password).length >= 8) {
            payload.passwordHash = hashPassword(payload.password);
          }
          delete payload.password;
          return sendJson(res, 200, await db.upsertStaff(payload));
        }
      }

      if (pathname.startsWith('/api/staff/') && pathname.endsWith('/reset-password') && req.method === 'POST') {
        const user = requireAuth(req, res);
        if (!user || !requireRole(user, ['admin'], res)) return;
        const id = decodeURIComponent(pathname.slice('/api/staff/'.length, -'/reset-password'.length));
        const body = await readBody(req);
        const newPassword = String(body.newPassword || '');
        if (newPassword.length < 8) {
          return sendJson(res, 400, { error: 'Kata sandi baru minimal 8 karakter.' });
        }
        const updated = await db.updateStaffPassword(id, hashPassword(newPassword));
        if (!updated) return sendJson(res, 404, { error: 'Staf tidak ditemukan.' });
        return sendJson(res, 200, { ok: true, staff: updated });
      }

      if (pathname.startsWith('/api/staff/')) {
        const user = requireAuth(req, res);
        if (!user || !requireRole(user, ['admin'], res)) return;
        const id = decodeURIComponent(pathname.slice('/api/staff/'.length));
        if (req.method === 'PUT' || req.method === 'POST') {
          const body = await readBody(req);
          const payload = { ...body, id };
          if (payload.password && String(payload.password).length >= 8) {
            payload.passwordHash = hashPassword(payload.password);
          }
          delete payload.password;
          return sendJson(res, 200, await db.upsertStaff(payload));
        }
      }

      return sendJson(res, 404, { error: 'Endpoint not found' });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Internal Server Error' });
    }
  }

  function serveStatic(req, res, pathname) {
    let reqPath = pathname === '/' ? '/index.html' : pathname;
    reqPath = decodeURIComponent(reqPath);
    const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(ROOT_DIR, safePath);

    if (!fullPath.startsWith(ROOT_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  }

  return http.createServer((req, res) => {
    const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (parsed.pathname.startsWith('/api/')) {
      return handleApi(req, res, parsed.pathname);
    }
    return serveStatic(req, res, parsed.pathname);
  });
}

if (require.main === module) {
  const db = createDatabaseAdapter();
  const server = createServer(db);
  server.listen(PORT, () => {
    console.log(`LaundryKu server running at http://localhost:${PORT} (DB driver: ${db.driver})`);
  });
}

module.exports = {
  createServer,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken
};
