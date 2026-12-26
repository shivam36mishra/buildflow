// Local browser smoke-test fixture. It never connects to a real database.
process.env.NODE_ENV = 'development';
process.env.CLIENT_URL = 'http://localhost:5173,http://localhost:5000';
process.env.JWT_SECRET = 'test-only-browser-fixture-key-not-for-deployment';
await import('./mock-store.js');
const { app } = await import('../src/app.js');
app.listen(5000, 'localhost', () => console.log('BuildFlow mocked browser smoke-test server at http://localhost:5000'));
