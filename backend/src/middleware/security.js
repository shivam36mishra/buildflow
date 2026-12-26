import { rateLimit } from 'express-rate-limit';
import { createHash } from 'node:crypto';

export const allowedOrigins = () => new Set((process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(x => x.trim()).filter(Boolean));

export function checkRequestOrigin(req, res, next) {
  const origin = req.get('Origin');
  if (origin && !allowedOrigins().has(origin)) return res.status(403).json({ message: 'Request origin is not allowed.' });
  // Browsers cannot add a custom header to a cross-origin request without a
  // successful CORS preflight. Require an exact allowed origin for every write.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    if (!origin || req.get('X-BuildFlow-Request') !== '1')
      return res.status(403).json({ message: 'Request verification failed. Reload BuildFlow and try again.' });
    if (req.method !== 'DELETE' && req.path !== '/auth/logout' && !req.is('application/json'))
      return res.status(415).json({ message: 'Use application/json for this request.' });
  }
  next();
}
const limit = (n, windowMs, extra = {}) => rateLimit({
  windowMs, limit: n, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'Too many requests. Please wait and try again.' },
  ...extra,
});
export const apiLimit = limit(600, 15 * 60_000);
export const loginLimit = limit(10, 15 * 60_000, { skipSuccessfulRequests: true, identifier: 'login-ip' });
export const loginAccountLimit = limit(20, 15 * 60_000, {
  skipSuccessfulRequests: true, identifier: 'login-account',
  keyGenerator: req => createHash('sha256').update(typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : 'invalid-email').digest('hex'),
});
export const registrationLimit = limit(5, 60 * 60_000, { identifier: 'registration-ip' });
export const sensitiveLimit = limit(10, 15 * 60_000, {
  skipSuccessfulRequests: true, identifier: 'account-sensitive',
  keyGenerator: req => String(req.user._id),
});
