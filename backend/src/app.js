import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import { workersRouter, schedulesRouter, expensesRouter, reportsRouter } from './routes/workspaceRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import { allowedOrigins, checkRequestOrigin, apiLimit } from './middleware/security.js';

export const app = express();
app.disable('x-powered-by');
// Never trust arbitrary forwarded IP headers by default. Enable only behind
// a known reverse proxy, with the appropriate number of trusted hops.
if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
const prod = process.env.NODE_ENV === 'production';
app.use(helmet({
  strictTransportSecurity: prod ? undefined : false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"],
      upgradeInsecureRequests: prod ? [] : null,
    },
  },
}));
app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api', (req, res, next) => {
  if (req.get('Origin') && !allowedOrigins().has(req.get('Origin'))) return res.status(403).json({ message: 'Request origin is not allowed.' });
  next();
});
app.use('/api', cors({
  origin: (origin, callback) => callback(null, !!origin && allowedOrigins().has(origin)),
  credentials: true, methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-BuildFlow-Request'], maxAge: 600,
}));
app.use('/api', apiLimit);
app.use('/api', checkRequestOrigin);
app.use('/api', express.json({ limit: '32kb', strict: true, inflate: false }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'BuildFlow API' }));
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/workers', workersRouter);
app.use('/api/schedules', schedulesRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/settings', settingsRoutes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
// Optional same-origin production build (build frontend first).
const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
if (existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist, { dotfiles: 'deny', index: false, setHeaders(res, file) {
    // Only Vite content-hashed assets may be cached immutably. PWA files and HTML revalidate.
    const relative = path.relative(dist, file).split(path.sep).join('/');
    res.set('Cache-Control', prod && relative.startsWith('assets/') && /-[A-Za-z0-9_-]{8,}\./.test(relative) ? 'public, max-age=31536000, immutable' : 'no-cache');
  } }));
  app.get(/^\/(?!api(?:\/|$)).*$/, (_req, res) => { res.set('Cache-Control', 'no-store'); res.sendFile(path.join(dist, 'index.html')); });
}
app.use((_req, res) => res.status(404).json({ message: 'Not found.' }));
app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON request.' });
  if (err.status === 400 || err.name === 'CastError') return res.status(400).json({ message: 'Invalid request.' });
  if (err.status === 415) return res.status(415).json({ message: 'Unsupported request encoding.' });
  if (err.code === 11000) return res.status(409).json({ message: 'A record with this value already exists.' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: 'Record validation failed.' });
  // Do not log raw error objects, which can contain database URI, credentials,
  // user data, or request payloads.
  console.error('API request failed:', err.name || 'Error', typeof err.code === 'number' ? err.code : '');
  res.status(500).json({ message: 'Internal server error.' });
});
