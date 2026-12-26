import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';

const issuer = 'buildflow-api';
const audience = 'buildflow-web';
export const hashTokenId = id => createHash('sha256').update(id).digest('hex');
export const cookieName = () => process.env.NODE_ENV === 'production' ? '__Host-buildflow_session' : 'buildflow_session';
const cookieOptions = () => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
  path: '/',
});
export function readCookie(req) {
  const name = cookieName();
  const values = (req.headers.cookie || '').split(';').map(part => part.trim()).filter(part => part.startsWith(name + '='));
  // Reject duplicate cookie names (cookie tossing) and excessively long credentials.
  if (values.length !== 1) return null;
  const value = values[0].slice(name.length + 1);
  return value.length <= 2048 && /^[A-Za-z0-9_.-]+$/.test(value) ? value : null;
}
export function verifySessionToken(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'], issuer, audience });
    if (!decoded || typeof decoded !== 'object' || typeof decoded.id !== 'string' || !/^[0-9a-f]{24}$/i.test(decoded.id) || typeof decoded.jti !== 'string' || !/^[0-9a-f]{64}$/.test(decoded.jti) ||
        !Number.isSafeInteger(decoded.version) || decoded.version < 0 || !Number.isSafeInteger(decoded.exp)) return null;
    return decoded;
  } catch { return null; }
}
export async function issueSession(req, res, user, rememberMe) {
  // Rotate the current session on authentication; never accept a browser-supplied ID.
  const previous = verifySessionToken(readCookie(req));
  if (previous) await Session.deleteOne({ tokenIdHash: hashTokenId(previous.jti), owner: previous.id });
  const seconds = rememberMe === true ? 7 * 24 * 60 * 60 : 12 * 60 * 60;
  const jti = randomBytes(32).toString('hex');
  const token = jwt.sign({ id: String(user._id), version: user.tokenVersion ?? 0 }, process.env.JWT_SECRET,
    { algorithm: 'HS256', issuer, audience, jwtid: jti, expiresIn: seconds });
  await Session.create({ tokenIdHash: hashTokenId(jti), owner: user._id, expiresAt: new Date(Date.now() + seconds * 1000) });
  res.cookie(cookieName(), token, { ...cookieOptions(), ...(rememberMe === true ? { maxAge: seconds * 1000 } : {}) });
}
export async function revokeSession(req, res) {
  const decoded = verifySessionToken(readCookie(req));
  if (decoded) await Session.deleteOne({ tokenIdHash: hashTokenId(decoded.jti), owner: decoded.id });
  clearSessionCookie(res);
}
export function clearSessionCookie(res) {
  res.clearCookie(cookieName(), cookieOptions());
}
