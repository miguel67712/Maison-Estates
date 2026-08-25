import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { testConnection } from './lib/db';
import authRoutes from './routes/auth';
import propertyRoutes from './routes/properties';
import { inquiryRouter, favoriteRouter, bookingRouter, transactionRouter, adminRouter } from './routes/other';

const app  = express();
const PORT = Number(process.env.PORT) || 4000;

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.set('trust proxy', 1);

// CORS
app.use(cors({
  origin:         process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials:    true,
  methods:        ['GET','POST','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Global rate limit (NFR-2)
app.use(rateLimit({
  windowMs: 15 * 60_000, max: 300,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
}));

// Strict auth limiter (prevents brute-force)
const authLimiter = rateLimit({
  windowMs: 15 * 60_000, max: 20,
  message: { error: 'Too many auth attempts. Please wait 15 minutes.' },
});

// Serve uploaded images
app.use('/uploads', express.static(path.join(process.cwd(), process.env.UPLOAD_DIR || 'uploads'), {
  maxAge: '7d',
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

// Routes
app.use('/api/auth',         authLimiter, authRoutes);
app.use('/api/properties',   propertyRoutes);
app.use('/api/inquiries',    inquiryRouter);
app.use('/api/favorites',    favoriteRouter);
app.use('/api/bookings',     bookingRouter);
app.use('/api/transactions', transactionRouter);
app.use('/api/admin',        adminRouter);

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() }));

// 404
app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: `File exceeds ${process.env.MAX_FILE_SIZE_MB || 5}MB limit` });
    return;
  }
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  try {
    await testConnection();
    console.log('✅ MySQL connected');
  } catch (err: any) {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   → Check .env DB_* settings and ensure MySQL is running');
    console.error('   → Run: npm run db:init to create the database');
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`🚀 Maison Estates API → http://localhost:${PORT}`);
    console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'development'}`);
  });
}

start();
