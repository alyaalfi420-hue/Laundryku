'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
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
const db = createDatabaseAdapter();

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
    'Access-Control-Allow-Headers': 'Content-Type'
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

async function handleApi(req, res, pathname) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, driver: db.driver });
    }

    if (pathname === '/api/bootstrap' && req.method === 'GET') {
      const data = await db.getBootstrap();
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/orders' && req.method === 'GET') {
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
        const body = await readBody(req);
        const saved = await db.upsertOrder({ ...body, resi });
        return sendJson(res, 200, saved);
      }
      if (req.method === 'DELETE') {
        return sendJson(res, 200, await db.deleteOrder(resi));
      }
    }

    if (pathname === '/api/services') {
      if (req.method === 'GET') return sendJson(res, 200, await db.getServices());
      if (req.method === 'POST') {
        const body = await readBody(req);
        return sendJson(res, 200, await db.upsertService(body));
      }
    }

    if (pathname === '/api/vouchers') {
      if (req.method === 'GET') return sendJson(res, 200, await db.getVouchers());
      if (req.method === 'POST') {
        const body = await readBody(req);
        return sendJson(res, 200, await db.upsertVoucher(body));
      }
    }

    if (pathname === '/api/staff') {
      if (req.method === 'GET') return sendJson(res, 200, await db.getStaff());
      if (req.method === 'POST') {
        const body = await readBody(req);
        return sendJson(res, 200, await db.upsertStaff(body));
      }
    }

    if (pathname.startsWith('/api/staff/')) {
      const id = decodeURIComponent(pathname.slice('/api/staff/'.length));
      if (req.method === 'PUT' || req.method === 'POST') {
        const body = await readBody(req);
        return sendJson(res, 200, await db.upsertStaff({ ...body, id }));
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

const server = http.createServer((req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (parsed.pathname.startsWith('/api/')) {
    return handleApi(req, res, parsed.pathname);
  }
  return serveStatic(req, res, parsed.pathname);
});

server.listen(PORT, () => {
  console.log(`LaundryKu server running at http://localhost:${PORT} (DB driver: ${db.driver})`);
});

