import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { isIP } from 'node:net';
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
// Render's public Cloudflare ingress rejects caller-supplied CF-Connecting-IP.
// This is NOT safe for a service reachable by untrusted private-network callers.
// Operator opt-in only; direct development requests and missing headers use req.ip.
export function clientRateLimitKey(req, env = process.env) {
  const edge = env.TRUST_RENDER_EDGE === '1' && env.RENDER === 'true' && env.NODE_ENV === 'production';
  const candidate = edge ? req.get('CF-Connecting-IP') : undefined;
  return ipKeyGenerator(candidate && isIP(candidate) ? candidate : req.ip || req.socket.remoteAddress || 'unknown');
}
const emailKey = req => createHash('sha256').update(typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : 'invalid-email').digest('hex');
const limit = (n, windowMs, extra = {}) => rateLimit({
  windowMs, limit: n, keyGenerator: req => clientRateLimitKey(req), standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'Too many requests. Please wait and try again.' },
  ...extra,
});
export const apiLimit = limit(600, 15 * 60_000);
export const loginLimit = limit(10, 15 * 60_000, { skipSuccessfulRequests: true, identifier: 'login-ip' });
export const loginAccountLimit = limit(20, 15 * 60_000, {
  skipSuccessfulRequests: true, identifier: 'login-account',
  keyGenerator: emailKey,
});
export const registrationLimit = limit(5, 60 * 60_000, { identifier: 'registration-ip' });
export const sensitiveLimit = limit(10, 15 * 60_000, {
  skipSuccessfulRequests: true, identifier: 'account-sensitive',
  keyGenerator: req => String(req.user._id),
});

export const recoveryLimit = limit(8, 15 * 60_000, { identifier: 'recovery-ip' });
export const recoveryAccountLimit = limit(3, 15 * 60_000, { identifier: 'recovery-account', keyGenerator: emailKey });
export const actionTokenLimit = limit(20, 15 * 60_000, { identifier: 'email-action-ip' });
export const verificationSendLimit = limit(3, 15 * 60_000, { identifier: 'verification-account', keyGenerator: req => String(req.user._id) });
