import { Router } from 'express';
import { readDB, writeDB } from '../utils/db.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = readDB();
  res.json(db.site);
});

router.put('/marquee', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { text } = req.body || {};
  if (!text || !text.trim()) return res.status(400).json({ message: 'text is required' });

  const db = readDB();
  db.site.marquee = text.trim();
  writeDB(db);
  res.json(db.site);
});

router.post('/slides', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const { title, image } = req.body || {};
  if (!title || !image) return res.status(400).json({ message: 'title and image are required' });

  const db = readDB();
  db.site.slides.push({ title, image });
  writeDB(db);
  res.status(201).json(db.site);
});

router.delete('/slides/:index', authenticate, requireRole('admin', 'superadmin'), (req, res) => {
  const db = readDB();
  const index = Number(req.params.index);
  if (!db.site.slides[index]) return res.status(404).json({ message: 'Slide not found' });

  db.site.slides.splice(index, 1);
  writeDB(db);
  res.json(db.site);
});

export default router;
