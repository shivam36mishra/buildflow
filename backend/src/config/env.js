export function validateEnv(env = process.env) {
  if (!env.MONGODB_URI || !/^mongodb(?:\+srv)?:\/\//.test(env.MONGODB_URI) || /<db_(?:username|password)>/.test(env.MONGODB_URI)) throw new Error('Configure a valid MONGODB_URI in backend/.env.');
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET, 'utf8') < 32 || /^replace_with|^your_(?:new_|long_)?secret/i.test(env.JWT_SECRET)) throw new Error('Set JWT_SECRET to a private random value of at least 32 bytes.');
  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid port.');
  const origins = (env.CLIENT_URL || 'http://localhost:5173').split(',').map(x => x.trim());
  for (const candidate of origins) {
    let url;
    try { url = new URL(candidate); } catch { throw new Error('CLIENT_URL must be one or more exact frontend origins.'); }
    if (url.origin !== candidate || !['http:', 'https:'].includes(url.protocol)) throw new Error('CLIENT_URL must use exact origins without paths or trailing slashes.');
    if (env.NODE_ENV === 'production' && url.protocol !== 'https:') throw new Error('Production CLIENT_URL must use HTTPS.');
  }
  if (env.TRUST_PROXY_HOPS !== undefined && !/^[0-9]$/.test(env.TRUST_PROXY_HOPS)) throw new Error('TRUST_PROXY_HOPS must be an integer from 0–9, only for a known proxy.');
  if (env.TRUST_RENDER_EDGE && (env.TRUST_RENDER_EDGE !== '1' || env.RENDER !== 'true' || env.NODE_ENV !== 'production' || Number(env.TRUST_PROXY_HOPS || 0) > 0))
    throw new Error('TRUST_RENDER_EDGE requires a public Render production service without untrusted private callers; do not combine it with TRUST_PROXY_HOPS.');
  if (env.RESEND_API_KEY || env.MAIL_FROM || env.APP_PUBLIC_URL) {
    if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.APP_PUBLIC_URL) throw new Error('Configure all three email settings: RESEND_API_KEY, MAIL_FROM, APP_PUBLIC_URL.');
    let url;
    try { url = new URL(env.APP_PUBLIC_URL); } catch { throw new Error('APP_PUBLIC_URL must be an exact frontend origin.'); }
    if (url.origin !== env.APP_PUBLIC_URL || !origins.includes(url.origin) || (env.NODE_ENV === 'production' && url.protocol !== 'https:'))
      throw new Error('APP_PUBLIC_URL must match an allowed frontend origin and use HTTPS in production.');
  }
  return port;
}
