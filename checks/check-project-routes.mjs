import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canonicalBudget } from '../backend/src/services/budget.js';
import { test } from 'node:test';

// Lightweight route-level contract tests using a mock model; not a live DB test.
const projectId = '507f1f77bcf86cd799439011';
const owner = '507f1f77bcf86cd799439012';
const otherOwner = '507f1f77bcf86cd799439013';
const valid = { name: 'Test project', location: 'Delhi', progress: 25, budget: '₹1.2 Cr', timeline: 'Jan – Dec 2027', status: 'On Track' };

function setup() {
  const handlers = {};
  let middleware, param;
  let records = [{ _id: projectId, owner, ...valid }];
  let lastQuery;
  const router = {
    use(fn) { middleware = fn; },
    param(_key, fn) { param = fn; },
    get(path, fn) { handlers['GET ' + path] = fn; },
    post(path, fn) { handlers['POST ' + path] = fn; },
    patch(path, fn) { handlers['PATCH ' + path] = fn; },
    delete(path, fn) { handlers['DELETE ' + path] = fn; },
  };
  const match = (record, query) => Object.entries(query).every(([key, value]) => record[key] === value);
  const Project = {
    find(query) { lastQuery = query; return { sort: () => ({lean: async () => records.filter(record => match(record, query))}) }; },
    findOne: async query => (lastQuery = query, records.find(record => match(record, query)) ?? null),
    create: async data => { const created = { _id: '507f1f77bcf86cd799439014', ...data }; records.push(created); return created; },
    findOneAndUpdate: async (query, update, options) => {
      lastQuery = query;
      assert.equal(options.runValidators, true);
      const row = records.find(record => match(record, query));
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
    findOneAndDelete: async query => {
      lastQuery = query;
      const row = records.find(record => match(record, query));
      if (row) records = records.filter(r => r !== row);
      return row ?? null;
    },
  };
  const protect = () => {};
  const source = readFileSync(new URL('../backend/src/routes/projectRoutes.js', import.meta.url), 'utf8')
    .replace(/^import .*;$/gm, '').replace('export default router;', '');
  new Function('Router', 'Project', 'Worker', 'Schedule', 'Expense', 'protect', 'canonicalBudget', source)(() => router, Project, { exists: async () => false }, { exists: async () => false }, { exists: async () => false }, protect, canonicalBudget);
  assert.equal(middleware, protect);
  const call = async (method, path, body, user = owner, id = projectId) => {
    const req = { body, user: { _id: user }, params: { id } };
    const result = { status: 200, data: null };
    const res = { status(code) { result.status = code; return this; }, json(data) { result.data = data; return this; } };
    let proceeded = false;
    if (path.includes(':id')) {
      param(req, res, () => { proceeded = true; }, id);
      if (!proceeded) return result;
    }
    await handlers[method + ' ' + path](req, res, error => { throw error; });
    return result;
  };
  return { call, query: () => lastQuery };
}

test('list returns only the authenticated owner’s projects', async () => {
  const { call, query } = setup();
  assert.equal((await call('GET', '/')).data.length, 1);
  assert.deepEqual(query(), { owner });
  assert.deepEqual((await call('GET', '/', undefined, otherOwner)).data, []);
});
test('create validates progress and ignores owner injection', async () => {
  const { call } = setup();
  const created = await call('POST', '/', { ...valid, owner: otherOwner });
  assert.equal(created.status, 201);
  assert.equal(created.data.owner, owner);
  assert.equal((await call('POST', '/', { ...valid, progress: 101 })).status, 400);
  assert.equal((await call('POST', '/', { ...valid, name: {} })).status, 400);
});
test('details are owner scoped; invalid IDs fail cleanly', async () => {
  const { call } = setup();
  assert.equal((await call('GET', '/:id')).data.name, valid.name);
  assert.equal((await call('GET', '/:id', undefined, otherOwner)).status, 404);
  assert.equal((await call('GET', '/:id', undefined, owner, '1')).status, 400);
});
test('patch only updates allowed fields for the owner', async () => {
  const { call } = setup();
  assert.equal((await call('PATCH', '/:id', { progress: 50 }, otherOwner)).status, 404);
  const changed = await call('PATCH', '/:id', { progress: 50, owner: otherOwner });
  assert.equal(changed.data.progress, 50);
  assert.equal(changed.data.owner, owner);
  assert.equal((await call('PATCH', '/:id', { status: 'Unknown' })).status, 400);
});
test('delete cannot remove another account’s project', async () => {
  const { call } = setup();
  assert.equal((await call('DELETE', '/:id', undefined, otherOwner)).status, 404);
  assert.equal((await call('DELETE', '/:id')).status, 200);
  assert.equal((await call('GET', '/:id')).status, 404);
});
