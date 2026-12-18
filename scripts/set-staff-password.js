'use strict';

/**
 * Skrip CLI aman untuk mengatur atau mereset kata sandi staf/admin
 * tanpa menghapus data lama dan tanpa menggunakan password default per role.
 *
 * Penggunaan:
 *   node scripts/set-staff-password.js <email-staf> <kata-sandi-baru>
 */

const fs = require('fs');
const path = require('path');
const { createDatabaseAdapter } = require('../database/db');
const { hashPassword } = require('../server');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

async function main() {
  const email = process.argv[2];
  const newPassword = process.argv[3];

  if (!email || !newPassword || newPassword.length < 8) {
    console.error('Penggunaan: node scripts/set-staff-password.js <email> <password_minimal_8_karakter>');
    process.exit(1);
  }

  const db = createDatabaseAdapter();
  const staff = await db.getStaffAuthByEmail(email);
  if (!staff) {
    console.error(`Akun staf dengan email "${email}" tidak ditemukan.`);
    process.exit(1);
  }

  const hashed = hashPassword(newPassword);
  await db.updateStaffPassword(staff.id, hashed);
  console.log(`Kata sandi untuk ${staff.name} (${staff.email}, role: ${staff.role}) berhasil diperbarui menggunakan scrypt hash.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Gagal memperbarui kata sandi:', err.message);
  process.exit(1);
});

