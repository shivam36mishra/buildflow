import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

// Needs Node 22.13+; verifies API contract using a fake Axios client.
const id = '507f1f77bcf86cd799439011';
const input = { name: 'Project', location: 'Delhi', progress: 10, budget: '₹2 Cr', timeline: '2027', status: 'On Track' };
const doc = { _id: id, ...input, owner: 'private-owner', __v: 0 };
const calls = [];
const api = {
  get: async (path, config) => (calls.push(['GET', path, config]), { data: path === '/projects' ? [doc] : doc }),
  post: async (path, body) => (calls.push(['POST', path, body]), { data: doc }),
  patch: async (path, body) => (calls.push(['PATCH', path, body]), { data: { ...doc, ...body } }),
  delete: async path => (calls.push(['DELETE', path]), { data: { message: 'Project deleted.' } }),
};
const source = stripTypeScriptTypes(
  readFileSync(new URL('../frontend/src/services/projectService.ts', import.meta.url), 'utf8'), { mode: 'transform' }
).replace(/^import .*;$/gm, '').replace(/^export /gm, '');
const service = new Function('api', 'axios', source + '\nreturn { getProjects, getProjectById, addProject, updateProject, deleteProject, projectErrorMessage };')(api, { isAxiosError: error => error.isAxiosError });
test('project data normalizes Mongo ID and excludes owner metadata', async () => {
  const projects = await service.getProjects();
  assert.deepEqual(projects, [{ id, ...input }]);
  assert.deepEqual(await service.getProjectById(id), { id, ...input });
});
test('create, update and delete call the correct backend endpoints', async () => {
  assert.deepEqual(await service.addProject(input), { id, ...input });
  assert.equal((await service.updateProject(id, { ...input, progress: 70 })).progress, 70);
  await service.deleteProject(id);
  assert.deepEqual(calls.slice(-3), [
    ['POST', '/projects', input],
    ['PATCH', '/projects/' + id, { ...input, progress: 70 }],
    ['DELETE', '/projects/' + id],
  ]);
});
test('failed requests have useful messages', () => {
  assert.match(service.projectErrorMessage({ isAxiosError: true, response: { status: 401 } }), /session has expired/);
  assert.match(service.projectErrorMessage({ isAxiosError: true }), /Unable to reach/);
});
