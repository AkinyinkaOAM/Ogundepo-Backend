import { Router } from 'express';
import { readDB, writeDB } from '../utils/db.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = readDB();
  res.json({ folders: db.gallery });
});

router.post('/folders', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { id, title, type, cover } = req.body || {};
  if (!id || !title || !type) {
    return res.status(400).json({ message: 'id, title and type are required' });
  }

  const db = readDB();
  if (db.gallery.some((f) => f.id === id)) {
    return res.status(409).json({ message: 'A folder with that id already exists' });
  }

  const folder = { id, title, type, cover: cover || '', items: [] };
  db.gallery.push(folder);
  writeDB(db);
  res.status(201).json(folder);
});

router.delete('/folders/:id', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const db = readDB();
  if (!db.gallery.some((f) => f.id === req.params.id)) {
    return res.status(404).json({ message: 'Folder not found' });
  }
  db.gallery = db.gallery.filter((f) => f.id !== req.params.id);
  writeDB(db);
  res.json({ message: 'Folder removed' });
});

router.patch('/folders/:id', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { title, cover } = req.body || {};
  const db = readDB();
  const folder = db.gallery.find((f) => f.id === req.params.id);
  if (!folder) return res.status(404).json({ message: 'Folder not found' });

  if (title !== undefined) folder.title = title;
  if (cover !== undefined) folder.cover = cover;
  writeDB(db);
  res.json(folder);
});

router.post('/folders/:id/items', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { title, src } = req.body || {};
  if (!title || !src) return res.status(400).json({ message: 'title and src are required' });

  const db = readDB();
  const folder = db.gallery.find((f) => f.id === req.params.id);
  if (!folder) return res.status(404).json({ message: 'Folder not found' });

  folder.items.push({ title, src });
  writeDB(db);
  res.status(201).json(folder);
});

router.patch('/folders/:id/items/:index', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { title, src } = req.body || {};
  const db = readDB();
  const folder = db.gallery.find((f) => f.id === req.params.id);
  const index = Number(req.params.index);
  if (!folder || !folder.items[index]) return res.status(404).json({ message: 'Item not found' });

  if (title !== undefined) folder.items[index].title = title;
  if (src !== undefined) folder.items[index].src = src;
  writeDB(db);
  res.json(folder);
});

router.delete('/folders/:id/items/:index', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const db = readDB();
  const folder = db.gallery.find((f) => f.id === req.params.id);
  const index = Number(req.params.index);
  if (!folder || !folder.items[index]) return res.status(404).json({ message: 'Item not found' });

  folder.items.splice(index, 1);
  writeDB(db);
  res.json(folder);
});

// Rearrange a folder's items (order = full list of current indices in the desired sequence).
router.post('/folders/:id/items/reorder', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { order } = req.body || {};
  const db = readDB();
  const folder = db.gallery.find((f) => f.id === req.params.id);
  if (!folder) return res.status(404).json({ message: 'Folder not found' });

  const sameSet = Array.isArray(order) && order.length === folder.items.length &&
    [...order].sort((a, b) => a - b).every((v, i) => v === i);
  if (!sameSet) {
    return res.status(400).json({ message: 'Order list must match the existing items exactly' });
  }

  folder.items = order.map((index) => folder.items[index]);
  writeDB(db);
  res.json(folder);
});

export default router;
