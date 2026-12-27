// Local browser smoke-test fixture. It never connects to a real database.
process.env.NODE_ENV = 'development';
process.env.CLIENT_URL = 'http://localhost:5173,http://localhost:5000';
process.env.JWT_SECRET = 'test-only-browser-fixture-key-not-for-deployment';
const { first } = await import('./mock-store.js');
if (process.env.BF_SEED_LEGACY_EXPENSE === '1') {
  const { default: Expense } = await import('../src/models/Expense.js');
  const expense = await Expense.create({ owner:first, date:'2026-12-26', description:'Historical materials', category:'Materials', amount:200, status:'Paid' });
  delete expense.projectId; // simulate saved data from before the new field existed
}
const { app } = await import('../src/app.js');
app.listen(5000, 'localhost', () => console.log('BuildFlow mocked browser smoke-test server at http://localhost:5000'));
