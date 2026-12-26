// Test-only local TLS server. Never use a self-signed test certificate in production.
import https from 'node:https';
import { readFileSync } from 'node:fs';
process.env.NODE_ENV = 'production';
process.env.CLIENT_URL = 'https://localhost:5443';
process.env.JWT_SECRET = 'test-only-https-fixture-key-not-for-deployment';
await import('./mock-store.js');
const { app } = await import('../src/app.js');
const server = https.createServer({
  key: readFileSync(process.env.TEST_TLS_KEY),
  cert: readFileSync(process.env.TEST_TLS_CERT)
}, app);
server.listen(5443, 'localhost', () => console.log('Local HTTPS fixture listening on port 5443'));
