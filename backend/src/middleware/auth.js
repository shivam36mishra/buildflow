import User from '../models/User.js';
import Session from '../models/Session.js';
import { hashTokenId, readCookie, verifySessionToken } from '../services/sessionService.js';

export async function protect(req, res, next) {
  const decoded = verifySessionToken(readCookie(req));
  if (!decoded) return res.status(401).json({ message: 'Authentication required or session expired. Please sign in again.' });
  try {
    const session = await Session.exists({ tokenIdHash: hashTokenId(decoded.jti), owner: decoded.id, expiresAt: { $gt: new Date() } });
    if (!session) return res.status(401).json({ message: 'Session expired or revoked. Please sign in again.' });
    const user = await User.findById(decoded.id).select('-password');
    if (!user || decoded.version !== (user.tokenVersion ?? 0))
      return res.status(401).json({ message: 'Session revoked. Please sign in again.' });
    req.user = user;
    next();
  } catch (error) { next(error); }
}
