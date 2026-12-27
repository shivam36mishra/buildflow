import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { loginLimit, loginAccountLimit, registrationLimit, recoveryLimit, recoveryAccountLimit, actionTokenLimit, verificationSendLimit } from '../middleware/security.js';
import { issueSession, revokeSession, clearSessionCookie } from '../services/sessionService.js';

import { mailConfigured, queueAccountAction, sendAccountAction, validActionToken, hashActionToken } from '../services/accountMail.js';

const router = Router();
const publicUser = user => ({ id: String(user._id), name: user.name, email: user.email, role: user.role, emailVerified: Boolean(user.emailVerifiedAt) });
// A missing account still executes bcrypt once, reducing account-enumeration timing differences.
const dummyHash = bcrypt.hashSync('BuildFlow-invalid-credential-placeholder', 12);
export const passwordInput = p => typeof p === 'string' && p.length > 0 && Buffer.byteLength(p, 'utf8') <= 72;
export const newPasswordInput = p => passwordInput(p) && [...p].length >= 8;
export const normalizedEmail = value => typeof value === 'string' && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : null;

router.post('/register', registrationLimit, async (req, res, next) => {
  try {
    const { name, email, password, rememberMe } = req.body || {};
    const normalized = normalizedEmail(email);
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || !normalized || !newPasswordInput(password) || (rememberMe !== undefined && typeof rememberMe !== 'boolean'))
      return res.status(400).json({ message: 'Name, valid email and password (8 characters minimum, 72 UTF-8 bytes maximum) are required.' });
    if (await User.exists({ email: normalized }))
      return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name: name.trim(), email: normalized, password: await bcrypt.hash(password, 12) });
    await issueSession(req, res, user, rememberMe);
    res.status(201).json({ user: publicUser(user) });
    queueAccountAction(user, 'verification');
  } catch (error) { next(error); }
});

router.post('/login', loginLimit, loginAccountLimit, async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body || {};
    const normalized = normalizedEmail(email);
    if (!normalized || !passwordInput(password) || (rememberMe !== undefined && typeof rememberMe !== 'boolean'))
      return res.status(400).json({ message: 'Enter a valid email and password.' });
    const user = await User.findOne({ email: normalized }).select('+password');
    const matches = await bcrypt.compare(password, user?.password || dummyHash);
    if (!user || !matches) return res.status(401).json({ message: 'Invalid email or password.' });
    await issueSession(req, res, user, rememberMe);
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

router.post('/logout', async (req, res, next) => {
  try { await revokeSession(req, res); res.json({ message: 'Signed out.' }); }
  catch (error) { next(error); }
});
router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));
// Start recovery with the same response for every valid email, regardless of account existence.
router.post('/forgot-password', recoveryLimit, recoveryAccountLimit, (req, res) => {
  const email = normalizedEmail(req.body?.email);
  if (!email) return res.status(400).json({ message: 'Enter a valid email address.' });
  if (!mailConfigured()) return res.status(503).json({ message: 'Email recovery is not configured. Contact the BuildFlow administrator.' });
  res.status(202).json({ message: 'If that email is registered, you will receive a reset link shortly.' });
  // Run the account lookup and delivery after the identical response to reduce enumeration.
  void (async () => {
    const user = await User.findOne({ email }).select('+password');
    if (user) await sendAccountAction(user, 'reset');
  })().catch(() => console.warn('Account recovery mail delivery failed.'));
});
router.post('/reset-password', actionTokenLimit, async (req, res, next) => {
  try {
    const { token, password } = req.body || {};
    if (!validActionToken(token) || !newPasswordInput(password)) return res.status(400).json({ message: 'Enter a valid reset link and a password of at least 8 characters (72 UTF-8 bytes maximum).' });
    const hash = hashActionToken(token);
    const filter = { resetTokenHash: hash, resetTokenExpiresAt: { $gt: new Date() } };
    if (!await User.exists(filter)) return res.status(400).json({ message: 'That link is invalid or expired. Request a new reset link.' });
    const result = await User.updateOne({ ...filter, resetTokenExpiresAt: { $gt: new Date() } }, {
      $set: { password: await bcrypt.hash(password, 12) },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
      $inc: { tokenVersion: 1 },
    });
    if (!result.modifiedCount) return res.status(400).json({ message: 'That link is invalid or expired. Request a new reset link.' });
    clearSessionCookie(res);
    res.json({ message: 'Password updated. Sign in with your new password.' });
  } catch (error) { next(error); }
});
router.post('/verification/resend', protect, verificationSendLimit, (req, res) => {
  if (req.user.emailVerifiedAt) return res.json({ message: 'Your email is already verified.' });
  if (!mailConfigured()) return res.status(503).json({ message: 'Email verification is not configured. Contact the BuildFlow administrator.' });
  res.status(202).json({ message: 'A verification link will be sent shortly. Check your inbox and spam folder.' });
  queueAccountAction(req.user, 'verification');
});
router.post('/verify-email', actionTokenLimit, async (req, res, next) => {
  try {
    const token = req.body?.token;
    if (!validActionToken(token)) return res.status(400).json({ message: 'That verification link is invalid or expired.' });
    const result = await User.updateOne({ verifyTokenHash: hashActionToken(token), verifyTokenExpiresAt: { $gt: new Date() } }, {
      $set: { emailVerifiedAt: new Date() },
      $unset: { verifyTokenHash: 1, verifyTokenExpiresAt: 1 },
    });
    if (!result.modifiedCount) return res.status(400).json({ message: 'That verification link is invalid or expired. Request a new one in Settings.' });
    res.json({ message: 'Email verified successfully.' });
  } catch (error) { next(error); }
});
export default router;
