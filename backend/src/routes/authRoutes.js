import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { loginLimit, loginAccountLimit, registrationLimit } from '../middleware/security.js';
import { issueSession, revokeSession } from '../services/sessionService.js';

const router = Router();
const publicUser = user => ({ id: String(user._id), name: user.name, email: user.email, role: user.role });
// A missing account still executes bcrypt once, reducing account-enumeration timing differences.
const dummyHash = bcrypt.hashSync('BuildFlow-invalid-credential-placeholder', 12);
export const passwordInput = p => typeof p === 'string' && p.length > 0 && Buffer.byteLength(p, 'utf8') <= 72;
export const newPasswordInput = p => passwordInput(p) && [...p].length >= 15;
export const normalizedEmail = value => typeof value === 'string' && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : null;

router.post('/register', registrationLimit, async (req, res, next) => {
  try {
    const { name, email, password, rememberMe } = req.body || {};
    const normalized = normalizedEmail(email);
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || !normalized || !newPasswordInput(password) || (rememberMe !== undefined && typeof rememberMe !== 'boolean'))
      return res.status(400).json({ message: 'Name, valid email and password (15 characters minimum, 72 UTF-8 bytes maximum) are required.' });
    if (await User.exists({ email: normalized }))
      return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({ name: name.trim(), email: normalized, password: await bcrypt.hash(password, 12) });
    await issueSession(req, res, user, rememberMe);
    res.status(201).json({ user: publicUser(user) });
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
export default router;
