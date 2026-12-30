import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { readDB, writeDB } from '../utils/db.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate, requireRole('superadmin'));

router.get('/', (_req, res) => {
  const db = readDB();
  const admins = db.users
    .filter((u) => u.role === 'admin')
    .map((u) => ({ id: u.id, username: u.username, role: u.role, createdAt: u.createdAt }));
  res.json({ admins });
});

router.post('/', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const db = readDB();
  if (db.users.some((u) => u.username === username)) {
    return res.status(409).json({ message: 'Username already exists' });
  }

  const admin = {
    id: Date.now().toString(),
    username,
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'admin',
    createdAt: new Date().toISOString()
  };
  db.users.push(admin);
  writeDB(db);

  res.status(201).json({ id: admin.id, username: admin.username, role: admin.role });
});

router.delete('/:id', (req, res) => {
  const db = readDB();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target || target.role !== 'admin') {
    return res.status(404).json({ message: 'Admin not found' });
  }
  db.users = db.users.filter((u) => u.id !== req.params.id);
  writeDB(db);
  res.json({ message: 'Admin removed' });
});

export default router;
