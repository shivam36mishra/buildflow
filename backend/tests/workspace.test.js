import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import Session from '../src/models/Session.js';
import { hashTokenId } from '../src/services/sessionService.js';
import { validateEnv } from '../src/config/env.js';
import bcrypt from 'bcryptjs';
import { app } from '../src/app.js';

// End-to-end HTTP contract against the real Express routes and middleware.
// Only the Mongoose persistence methods are mocked; actual schema validation
// runs on create. No Atlas credentials or network connection required.
process.env.JWT_SECRET = 'test-secret-for-buildflow-only-123456789';
import { first, second, initialPassword, userRows } from './mock-store.js';
const projectData = { name: 'Site One', location: 'Delhi', progress: 10, budget: '₹2.5 Cr', timeline: '2027', status: 'At Risk' };
const workerData = { name: 'Worker One', role: 'Mason', phone: '1234567890', location: 'Delhi', status: 'Active', attendance: 96 };
const scheduleData = { task: 'Foundation', date: '2027-01-15', time: '09:30', status: 'Delayed' };
const expenseData = { description: 'Cement', date: '2027-01-01', category: 'Materials', amount: 1234.50, status: 'Pending' };

test('complete authenticated workspace API: CRUD, references, reports, settings and password', async t => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const baseURL = 'http://127.0.0.1:' + server.address().port + '/api';
  const origin = "http://localhost:5173";
  let a = "", b = "";
  const raw = async (method, path, body, cookie = a, extra = {}) => fetch(baseURL + path, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: origin, 'X-BuildFlow-Request': '1', ...(cookie ? { Cookie: cookie } : {}), ...extra },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  const call = async (method, path, body, cookie = a, expected = 200) => {
    const response = await raw(method, path, body, cookie);
    const json = await response.json();
    assert.equal(response.status, expected, method + ' ' + path + ': ' + JSON.stringify(json));
    const setCookie = response.headers.get('set-cookie');
    return setCookie ? { ...json, sessionCookie: setCookie.split(';')[0], setCookie } : json;
  };
  const firstLogin = await call('POST', '/auth/login', { email: 'first@example.test', password: initialPassword }, '', 200);
  const secondLogin = await call('POST', '/auth/login', { email: 'second@example.test', password: initialPassword, rememberMe: true }, '', 200);
  a = firstLogin.sessionCookie; b = secondLogin.sessionCookie;
  assert.ok(a); assert.ok(b);
  assert.equal(firstLogin.token, undefined);
  assert.match(firstLogin.setCookie, /HttpOnly/i);
  assert.match(firstLogin.setCookie, /SameSite=Lax/i);
  assert.doesNotMatch(firstLogin.setCookie, /Max-Age/i);
  assert.match(secondLogin.setCookie, /Max-Age=604800/i);
  let project, otherProject, worker, schedule, expense;
  await t.test('all protected resources require login; fresh accounts have no sample records', async () => {
    for (const path of ['/projects','/workers','/schedules','/expenses','/reports','/settings']) await call('GET', path, undefined, '', 401);
    const report = await call('GET', '/reports', undefined, a);
    for (const key of ['projects','workers','schedules','expenses']) assert.deepEqual(report[key], []);
  });
  await t.test('session and request security: origin, CSRF, headers, stale tokens, malformed requests', async () => {
    const probe = await raw('GET', '/projects');
    assert.equal(probe.status, 200);
    assert.equal(probe.headers.get('cache-control'), 'no-store');
    assert.equal(probe.headers.get('x-powered-by'), null);
    assert.equal(probe.headers.get('x-content-type-options'), 'nosniff');
    assert.match(probe.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(probe.headers.get('access-control-allow-origin'), origin);
    assert.equal(probe.headers.get('access-control-allow-credentials'), 'true');
    assert.equal((await raw('GET', '/projects', undefined, a, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await raw('POST', '/projects', projectData, a, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await raw('POST', '/projects', projectData, a, { 'X-BuildFlow-Request': '0' })).status, 403);
    assert.equal((await raw('POST', '/projects', projectData, a, { Origin: '' })).status, 403);
    assert.equal((await raw('POST', '/projects', projectData, a, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await raw('POST', '/projects', '{bad json', a)).status, 400);
    assert.equal((await raw('POST', '/projects', { name: 'a'.repeat(35_000) }, a)).status, 413);
    assert.equal((await raw('GET', '/projects', undefined, a + '; ' + a)).status, 401);
    const legacy = jwt.sign({ id: first, version: 0 }, process.env.JWT_SECRET);
    assert.equal((await raw('GET', '/projects', undefined, '', { Authorization: 'Bearer ' + legacy })).status, 401);
    assert.equal((await raw('GET', '/projects', undefined, 'buildflow_session=' + legacy)).status, 401);
    const forged = jwt.sign({ id: first, version: 0 }, 'untrusted-secret', { issuer: 'buildflow-api', audience: 'buildflow-web', jwtid: 'a'.repeat(64), expiresIn: 100 });
    assert.equal((await raw('GET', '/projects', undefined, 'buildflow_session=' + forged)).status, 401);
    const missing = jwt.sign({ id: first, version: 0 }, process.env.JWT_SECRET, { issuer: 'buildflow-api', audience: 'buildflow-web', jwtid: 'a'.repeat(64), expiresIn: 100 });
    assert.equal((await raw('GET', '/projects', undefined, 'buildflow_session=' + missing)).status, 401);
    const expired = jwt.sign({ id: first, version: 0 }, process.env.JWT_SECRET, { issuer: 'buildflow-api', audience: 'buildflow-web', jwtid: 'b'.repeat(64), expiresIn: -10 });
    await Session.create({ tokenIdHash: hashTokenId('b'.repeat(64)), owner: first, expiresAt: new Date(Date.now() + 60000) });
    assert.equal((await raw('GET', '/projects', undefined, 'buildflow_session=' + expired)).status, 401);
  });
  await t.test('registration hashes password, normalizes email, prevents role injection, logout revokes cookie', async () => {
    const registered = await call('POST', '/auth/register', { name: 'New User', email: ' REGISTERED@example.test ', password: 'NewUs3r!', role: 'Administrator' }, '', 201);
    assert.equal(registered.user.role, 'Site Manager');
    assert.equal(registered.user.email, 'registered@example.test');
    assert.equal(registered.token, undefined);
    assert.equal(registered.user.password, undefined);
    const stored = userRows.find(u => u.email === 'registered@example.test');
    assert.notEqual(stored.password, 'NewUs3r!');
    assert.equal(await bcrypt.compare('NewUs3r!', stored.password), true);
    await call('POST', '/auth/register', { name: 'New User', email: 'registered@example.test', password: 'NewUs3r!' }, '', 409);
    await call('POST', '/auth/register', { name: 'New User', email: 'other@example.test', password: 'a'.repeat(73) }, '', 400);
    await call('POST', '/auth/register', { name: 'New User', email: 'other@example.test', password: '7short!' }, '', 400);
    assert.equal((await call('GET','/auth/me',undefined, registered.sessionCookie)).user.id, registered.user.id);
    const logout = await call('POST', '/auth/logout', {}, registered.sessionCookie);
    assert.match(logout.setCookie, /Expires=Thu, 01 Jan 1970/i);
    await call('GET','/auth/me',undefined, registered.sessionCookie, 401);
  });
  await t.test('projects and workers create, edit, detail and owner isolation', async () => {
    project = await call('POST', '/projects', projectData, a, 201);
    otherProject = await call('POST', '/projects', {...projectData, name: 'Other site'}, b, 201);
    worker = await call('POST', '/workers', { ...workerData, projectId: project._id, owner: second }, a, 201);
    assert.equal(worker.projectId, project._id);
    assert.equal(worker.owner, undefined);
    assert.equal((await call('GET', '/workers/' + worker.id, undefined, a)).name, workerData.name);
    await call('POST', '/workers', { ...workerData, projectId: otherProject._id }, a, 400);
    await call('POST', '/workers', { ...workerData, projectId: project._id, attendance: 120 }, a, 400);
    await call('GET', '/workers/' + worker.id, undefined, b, 404);
    await call('PATCH', '/workers/' + worker.id, { name: 'Intruder' }, b, 404);
    worker = await call('PATCH', '/workers/' + worker.id, { name: 'Updated Worker', attendance: 90, owner: second }, a);
    assert.equal(worker.name, 'Updated Worker');
    assert.equal((await call('GET', '/workers', undefined, b)).length, 0);
    await call('DELETE', '/workers/' + worker.id, undefined, b, 404);
  });
  await t.test('schedules validate dates, time and linked ownership; linked deletions are blocked', async () => {
    await call('POST', '/schedules', { ...scheduleData, projectId: project._id, workerId: worker.id, date: '2027-02-30' }, a, 400);
    await call('POST', '/schedules', { ...scheduleData, projectId: project._id, workerId: worker.id, time: '25:00' }, a, 400);
    await call('POST', '/schedules', { ...scheduleData, projectId: otherProject._id, workerId: worker.id }, b, 400);
    schedule = await call('POST', '/schedules', { ...scheduleData, projectId: project._id, workerId: worker.id }, a, 201);
    assert.equal((await call('GET', '/schedules/' + schedule.id, undefined, a)).workerId, worker.id);
    await call('GET', '/schedules/' + schedule.id, undefined, b, 404);
    await call('PATCH', '/schedules/' + schedule.id, { projectId: otherProject._id }, a, 400);
    await call('PATCH', '/schedules/' + schedule.id, { status: 'Completed' }, b, 404);
    await call('DELETE', '/workers/' + worker.id, undefined, a, 409);
    await call('DELETE', '/projects/' + project._id, undefined, a, 409);
  });
  await t.test('expense CRUD and reports reflect real owner-scoped record changes', async () => {
    await call('POST', '/expenses', { ...expenseData, projectId: project._id, amount: -1 }, a, 400);
    expense = await call('POST', '/expenses', { ...expenseData, projectId: project._id }, a, 201);
    await call('POST', '/expenses', { ...expenseData, projectId: otherProject._id, amount: 9999 }, b, 201);
    const report = await call('GET', '/reports', undefined, a);
    assert.equal(report.projects.length, 1);
    assert.equal(report.workers[0].name, 'Updated Worker');
    assert.equal(report.summary.delayedTasks, 1);
    assert.equal(report.summary.pendingInvoices, 1234.5);
    const other = await call('GET', '/reports', undefined, b);
    assert.equal(other.workers.length, 0);
    assert.equal(other.summary.pendingInvoices, 9999);
    await call('GET', '/expenses/' + expense.id, undefined, b, 404);
    await call('PATCH', '/expenses/' + expense.id, { amount: 10 }, b, 404);
    await call('DELETE', '/expenses/' + expense.id, undefined, b, 404);
    await call('PATCH', '/expenses/' + expense.id, { status: 'Paid', amount: 1400 }, a);
    await call('PATCH', '/schedules/' + schedule.id, { status: 'Completed' }, a);
    const changed = await call('GET', '/reports', undefined, a);
    assert.equal(changed.summary.paidExpenses, 1400);
    assert.equal(changed.summary.pendingInvoices, 0);
    assert.equal(changed.summary.delayedTasks, 0);
    await call('DELETE', '/schedules/' + schedule.id, undefined, a);
    await call('DELETE', '/workers/' + worker.id, undefined, a);
    await call('DELETE', '/projects/' + project._id, undefined, a, 409);
    await call('DELETE', '/expenses/' + expense.id, undefined, a);
    await call('DELETE', '/projects/' + project._id, undefined, a);
    const empty = await call('GET', '/reports', undefined, a);
    for (const key of ['projects','workers','schedules','expenses']) assert.deepEqual(empty[key], []);
  });
  await t.test('settings read/write, safe designation, email confirmation and password revocation', async () => {
    assert.equal((await call('GET', '/settings', undefined, a)).fullName, 'First');
    await call('PATCH', '/settings', { email: 'new@example.test' }, a, 400);
    await call('PATCH', '/settings', { theme: 'invalid' }, a, 400);
    await call('PATCH', '/settings', { email: 'second@example.test', currentPassword: initialPassword }, a, 409);
    const changed = await call('PATCH', '/settings', { fullName: 'BuildFlow User', email: 'new@example.test', currentPassword: initialPassword, role: 'Administrator', theme: 'dark', scheduleAlerts: true, emailReports: true }, a);
    assert.equal(changed.fullName, 'BuildFlow User');
    assert.equal(changed.theme, 'dark');
    assert.equal(changed.emailReports, true);
    assert.equal(changed.role, 'Administrator');
    assert.equal(userRows[0].role, 'Site Manager');
    assert.equal(changed.password, undefined);
    assert.equal((await call('GET', '/settings', undefined, b)).fullName, 'Second');
    await call('POST', '/settings/password', { currentPassword: 'bad', newPassword: 'N3wPass!' }, a, 400);
    await call('POST', '/settings/password', { currentPassword: initialPassword, newPassword: '7short!' }, a, 400);
    await call('POST', '/settings/password', { currentPassword: initialPassword, newPassword: 'N3wPass!' }, a);
    await call('GET', '/settings', undefined, a, 401);
    await call('POST', '/auth/login', { email: 'new@example.test', password: initialPassword }, '', 401);
    const login = await call('POST', '/auth/login', { email: 'new@example.test', password: 'N3wPass!' }, '');
    assert.equal((await call('GET', '/settings', undefined, login.sessionCookie)).email, 'new@example.test');
  });
  await t.test('production cookie attributes, token rotation, and login throttling', async () => {
    const priorEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      const production = await call('POST', '/auth/login', { email: 'second@example.test', password: initialPassword, rememberMe: true }, '', 200);
      assert.match(production.setCookie, /^__Host-buildflow_session=/);
      assert.match(production.setCookie, /; Secure/i);
      assert.match(production.setCookie, /; HttpOnly/i);
      assert.doesNotMatch(production.setCookie, /Domain=/i);
      const rotated = await call('POST', '/auth/login', { email: 'second@example.test', password: initialPassword }, production.sessionCookie);
      await call('GET','/auth/me',undefined, production.sessionCookie, 401);
      await call('GET','/auth/me',undefined, rotated.sessionCookie);
    } finally {
      if (priorEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = priorEnv;
    }
    let limited = false;
    for (let attempt = 0; attempt < 12; attempt++) {
      const response = await raw('POST', '/auth/login', { email: 'second@example.test', password: 'incorrect-password' }, '');
      if (response.status === 429) { limited = true; assert.ok(response.headers.get('retry-after')); break; }
      assert.equal(response.status, 401);
    }
    assert.equal(limited, true);
  });

});


test('startup rejects missing, placeholder and weak secrets and unsafe deployment origins', () => {
  const base = { MONGODB_URI: 'mongodb://localhost/buildflow', JWT_SECRET: 'a'.repeat(32) };
  assert.equal(validateEnv(base), 5000);
  assert.throws(() => validateEnv({ ...base, JWT_SECRET: 'short' }), /JWT_SECRET/);
  assert.throws(() => validateEnv({ ...base, MONGODB_URI: 'mongodb+srv://<db_username>:<db_password>@host/buildflow' }), /MONGODB_URI/);
  assert.throws(() => validateEnv({ ...base, NODE_ENV: 'production' }), /HTTPS/);
  assert.throws(() => validateEnv({ ...base, CLIENT_URL: '*' }), /CLIENT_URL/);
  assert.throws(() => validateEnv({ ...base, TRUST_PROXY_HOPS: 'true' }), /TRUST_PROXY/);
  assert.equal(validateEnv({ ...base, CLIENT_URL: 'https://app.example.test', NODE_ENV: 'production' }), 5000);
});
