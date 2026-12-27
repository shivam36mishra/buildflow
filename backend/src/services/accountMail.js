import { createHash, randomBytes } from 'node:crypto';
import User from '../models/User.js';

export const hashActionToken = token => createHash('sha256').update(token).digest('hex');
export const validActionToken = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim() && process.env.MAIL_FROM?.trim() && process.env.APP_PUBLIC_URL?.trim());

// The configured public origin, never a request-controlled host or redirect URL.
function actionUrl(kind, token) {
  const url = new URL(kind === 'verification' ? '/verify-email' : '/reset-password', process.env.APP_PUBLIC_URL);
  url.hash = 'token=' + token; // fragments are not sent to web servers or in HTTP referrers
  return url.href;
}
let sendMail = async ({ to, subject, text }) => {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Email delivery unsuccessful');
};
// Only available to test processes; no public test route or secrets returned by the API.
export function setTestMailTransport(transport) {
  if (process.env.NODE_ENV !== 'test') throw new Error('Mail test transport is test-only');
  sendMail = transport;
}
const tokenFields = kind => kind === 'verification' ? ['verifyTokenHash', 'verifyTokenExpiresAt'] : ['resetTokenHash', 'resetTokenExpiresAt'];
export async function sendAccountAction(user, kind) {
  if (!mailConfigured() || !user || (kind === 'verification' && user.emailVerifiedAt)) return;
  const token = randomBytes(32).toString('hex');
  const [hash, expires] = tokenFields(kind);
  const minutes = kind === 'verification' ? 24 * 60 : 30;
  const filter = { _id: user._id, email: user.email };
  // Token replacement and consumption are single-document atomic operations.
  // Password/email changes invalidate outstanding recovery links.
  if (kind === 'reset') filter.password = user.password;
  else filter.emailVerifiedAt = null;
  const result = await User.updateOne(filter, {
    $set: { [hash]: hashActionToken(token), [expires]: new Date(Date.now() + minutes * 60_000) },
  });
  if (!result.modifiedCount) return;
  const url = actionUrl(kind, token);
  const verification = kind === 'verification';
  try {
    await sendMail({
      to: user.email,
      subject: verification ? 'Verify your BuildFlow email' : 'Reset your BuildFlow password',
      text: (verification ? 'Confirm your email address' : 'Choose a new password') + ' using this BuildFlow link:\n\n' + url +
        '\n\nThis link expires in ' + (verification ? '24 hours' : '30 minutes') + ' and works once. If you did not request it, ignore this email.',
    });
  } catch {
    // Do not retain unusable tokens if delivery was rejected; never log link or recipient.
    await User.updateOne({ _id: user._id, [hash]: hashActionToken(token) }, { $unset: { [hash]: 1, [expires]: 1 } });
    throw new Error('Account email delivery failed');
  }
}
export function queueAccountAction(user, kind) {
  if (!mailConfigured()) return;
  void sendAccountAction(user, kind).catch(() => console.warn('Account email delivery failed. Verify mail configuration.'));
}
