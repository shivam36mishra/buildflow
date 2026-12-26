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
  return port;
}
