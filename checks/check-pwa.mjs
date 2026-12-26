import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const publicDir = new URL('../frontend/public/', import.meta.url);
const distDir = new URL('../frontend/dist/', import.meta.url);
const pathTo = (root, pathname) => new URL(pathname.replace(/^\//, ''), root);
const manifest = JSON.parse(readFileSync(pathTo(publicDir, 'manifest.webmanifest'), 'utf8'));

test('manifest describes an installable BuildFlow app; icons and built files are valid', () => {
  assert.equal(manifest.name, 'BuildFlow');
  assert.equal(manifest.short_name, 'BuildFlow');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.id, '/');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.prefer_related_applications, false);
  for (const size of ['192x192', '512x512']) {
    assert.ok(manifest.icons.some(icon => icon.sizes === size && icon.purpose === 'any'));
  }
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
  for (const icon of [...manifest.icons, { src: '/icons/apple-touch-icon.png', sizes: '180x180' }]) {
    const png = readFileSync(pathTo(publicDir, icon.src));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
    assert.deepEqual(readFileSync(pathTo(distDir, icon.src)), png);
  }
  const html = readFileSync(pathTo(distDir, 'index.html'), 'utf8');
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png"/);
  for (const name of ['manifest.webmanifest', 'sw.js']) {
    assert.deepEqual(readFileSync(pathTo(distDir, name)), readFileSync(pathTo(publicDir, name)));
  }
});

test('service worker delegates API requests and non-navigation traffic; offline page is generic', async () => {
  const handlers = new Map();
  const self = {
    location: { origin: 'https://buildflow.example.test' },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (type, fn) => handlers.set(type, fn),
  };
  let fail = false;
  let fetchCalls = 0;
  const onlineResponse = new Response('online page', { status: 200 });
  vm.runInNewContext(readFileSync(fileURLToPath(pathTo(publicDir, 'sw.js')), 'utf8'), {
    self, URL, Response,
    fetch: async () => {
      fetchCalls++;
      if (fail) throw new TypeError('network unavailable');
      return onlineResponse;
    },
  }); // No caches API is present: accidental cache usage fails this test.
  for (const type of ['install', 'activate']) {
    let completed;
    handlers.get(type)({ waitUntil: promise => { completed = promise; } });
    await completed;
  }
  function dispatch(pathname, method = 'GET', mode = 'navigate', origin = self.location.origin) {
    let response;
    handlers.get('fetch')({
      request: { url: origin + pathname, method, mode },
      respondWith: value => { response = value; },
    });
    return response;
  }
  for (const args of [
    ['/api'], ['/api/auth/me'], ['/API/projects'], ['/api/projects', 'POST', 'cors'],
    ['/api/projects', 'PATCH', 'cors'], ['/api/projects/1', 'DELETE', 'cors'],
    ['/assets/index.js', 'GET', 'cors'], ['/', 'GET', 'navigate', 'https://other.example.test'],
    ['/projects', 'POST', 'navigate']
  ]) {
    assert.equal(dispatch(...args), undefined, `must not intercept ${args.join(' ')}`);
  }
  assert.equal(fetchCalls, 0);
  assert.equal(await dispatch('/dashboard'), onlineResponse);
  fail = true;
  const fallback = await dispatch('/dashboard');
  assert.equal(fallback.status, 503);
  assert.equal(fallback.headers.get('Cache-Control'), 'no-store');
  assert.match(await fallback.text(), /You're offline/);
  assert.equal(dispatch('/api/auth/me'), undefined);
});
