import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { sensitiveLimit } from '../middleware/security.js';
import { clearSessionCookie } from '../services/sessionService.js';
import { passwordInput, newPasswordInput } from './authRoutes.js';

import { queueAccountAction } from '../services/accountMail.js';

const router = Router();
router.use(protect);
const preferenceFields = ['projectUpdates', 'budgetAlerts', 'scheduleAlerts', 'emailReports'];
const serialize = user => ({
  fullName: user.name, email: user.email, role: user.designation || user.role || 'Site Manager',
  theme: user.theme || 'light',
  projectUpdates: user.preferences?.projectUpdates ?? true,
  budgetAlerts: user.preferences?.budgetAlerts ?? true,
  scheduleAlerts: user.preferences?.scheduleAlerts ?? false,
  emailReports: user.preferences?.emailReports ?? false,
  createdAt: user.createdAt, emailVerified: Boolean(user.emailVerifiedAt),
});
const validEmail = e => typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

router.get('/', (req, res) => res.json(serialize(req.user)));
router.patch('/', (req, res, next) => Object.hasOwn(req.body || {}, 'currentPassword') || (typeof req.body?.email === 'string' && req.body.email.trim().toLowerCase() !== req.user.email) ? sensitiveLimit(req, res, next) : next(), async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ message: 'Settings are required.' });
    const updates = {};
    let verifiedPassword;
    if (Object.hasOwn(body, 'fullName')) {
      if (typeof body.fullName !== 'string' || !body.fullName.trim() || body.fullName.trim().length > 80)
        return res.status(400).json({ message: 'Enter a name of 1–80 characters.' });
      updates.name = body.fullName.trim();
    }
    if (Object.hasOwn(body, 'email')) {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!validEmail(email)) return res.status(400).json({ message: 'Enter a valid email address.' });
      if (email !== req.user.email) {
        const user = await User.findById(req.user._id).select('+password');
        if (!user || !passwordInput(body.currentPassword) || !await bcrypt.compare(body.currentPassword, user.password))
          return res.status(400).json({ message: 'Enter your correct current password to change your email.' });
        if (await User.exists({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'This email is already registered.' });
        updates.email = email;
        updates.emailVerifiedAt = null;
        verifiedPassword = user.password;
      }
    }
    if (Object.hasOwn(body, 'role')) {
      if (!['Site Manager', 'Project Manager', 'Administrator'].includes(body.role))
        return res.status(400).json({ message: 'Invalid designation.' });
      updates.designation = body.role; // display preference, NEVER a permission change
    }
    if (Object.hasOwn(body, 'theme')) {
      if (!['light', 'dark'].includes(body.theme)) return res.status(400).json({ message: 'Invalid theme.' });
      updates.theme = body.theme;
    }
    for (const key of preferenceFields) {
      if (Object.hasOwn(body, key)) {
        if (typeof body[key] !== 'boolean') return res.status(400).json({ message: 'Invalid notification preference.' });
        updates['preferences.' + key] = body[key];
      }
    }
    if (!Object.keys(updates).length) return res.json(serialize(req.user));
    const updated = await User.findOneAndUpdate({ _id: req.user._id, ...(verifiedPassword ? { password: verifiedPassword } : {}) }, { $set: updates, ...(verifiedPassword ? { $unset: { verifyTokenHash: 1, verifyTokenExpiresAt: 1, resetTokenHash: 1, resetTokenExpiresAt: 1 } } : {}) }, { new: true, runValidators: true });
    if (!updated) return res.status(409).json({ message: 'Account changed. Please sign in again and retry.' });
    res.json(serialize(updated));
    if (verifiedPassword) queueAccountAction(updated, 'verification');
  } catch (error) { next(error); }
});
router.post('/password', sensitiveLimit, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!passwordInput(currentPassword) || !newPasswordInput(newPassword) || currentPassword === newPassword)
      return res.status(400).json({ message: 'Enter your current password and a different new password (8 characters minimum, 72 UTF-8 bytes maximum).' });
    const user = await User.findById(req.user._id).select('+password');
    if (!user || !await bcrypt.compare(currentPassword, user.password))
      return res.status(400).json({ message: 'Current password is incorrect.' });
    const result = await User.updateOne({ _id: user._id, password: user.password }, {
      $set: { password: await bcrypt.hash(newPassword, 12) },
      $inc: { tokenVersion: 1 },
      $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
    });
    if (!result.modifiedCount) return res.status(409).json({ message: 'Password was already changed. Sign in again.' });
    clearSessionCookie(res);
    res.json({ message: 'Password updated. Please sign in again.' });
  } catch (error) { next(error); }
});
export default router;
