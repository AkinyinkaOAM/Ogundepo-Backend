import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import familyRoutes from './routes/family.routes.js';
import galleryRoutes from './routes/gallery.routes.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import siteRoutes from './routes/site.routes.js';
import { seedSuperAdmin } from './utils/seed.js';

dotenv.config();
seedSuperAdmin();

const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors());
app.use(express.json());
app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'Ogundepo API' }));
app.use('/api/auth', authRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/family', familyRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/site', siteRoutes);
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
