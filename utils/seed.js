import bcrypt from 'bcryptjs';
import { readDB, writeDB } from './db.js';

// Ensures a super admin account exists on first boot.
export function seedSuperAdmin() {
  const db = readDB();
  if (db.users.some((u) => u.role === 'superadmin')) return;

  const username = process.env.SUPERADMIN_USERNAME || 'superadmin';
  const password = process.env.SUPERADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = bcrypt.hashSync(password, 10);

  db.users.push({
    id: Date.now().toString(),
    username,
    passwordHash,
    role: 'superadmin',
    createdAt: new Date().toISOString()
  });

  writeDB(db);
  console.log(`Seeded super admin account "${username}". Change the password after first login.`);
}
