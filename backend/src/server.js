import 'dotenv/config';
import { connectDB } from './config/db.js';
import { validateEnv } from './config/env.js';

try {
  const port = validateEnv();
  // Load middleware only after validating configuration.
  const { app } = await import('./app.js');
  await connectDB();
  const host = process.env.NODE_ENV === 'production' ? '0.0.0.0' : 'localhost';
  const server = app.listen(port, host, () => console.log('BuildFlow API running on port ' + port));
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
} catch (error) {
  // Environment validation messages are safe; database connection errors can contain private details.
  console.error('Backend startup failed. Check backend/.env, MongoDB Atlas Network Access and credentials. ' +
    (error.name === 'Error' && /^(Configure a valid MONGODB_URI|Set JWT_SECRET|PORT must|CLIENT_URL must|Production CLIENT_URL|TRUST_PROXY_HOPS)/.test(error.message) ? error.message : error.name));
  process.exit(1);
}
