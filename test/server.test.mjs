// Runs the real server bundle with Atlassian's API replaced, so wiring mistakes show up before a deploy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const calls = [];
let raw = '<ol><li>Remove the side guard.</li><li>Slide out the worn roller.</li></ol>',
  version = 3;
globalThis.__api = (product, path, init) => {
  calls.push({ product, path, method: init?.method || 'GET', body: init?.body && JSON.parse(init.body) });
  let b = {};
  if (path.includes('/issue/') && path.includes('fields=summary'))
    b = { fields: { summary: 'Replace conveyor belt roller on line 3' } };
  if (path.includes('/search?cql'))
    b = {
      _links: { base: 'https://x/wiki' },
      results: [
        { url: '/p/9', content: { id: '9', title: 'Conveyor roller replacement' } },
        { url: '/p/8', content: { id: '8', title: 'Holiday rota' } },
      ],
    };
  if (path.includes('/pages?'))
    b = {
      results: [
        { id: '7', title: 'Belt roller swap', _links: { webui: '/p/7' } },
        { id: '9', title: 'Conveyor roller replacement', _links: { webui: '/p/9' } },
      ],
    };
  if (path.includes('/pages/9')) {
    if (init?.method === 'PUT') {
      raw = JSON.parse(init.body).body.value;
      version++;
    }
    b = {
      id: '9',
      title: 'Conveyor roller replacement',
      status: 'current',
      version: { number: version },
      body: { storage: { value: raw } },
      _links: { base: 'https://x/wiki', webui: '/p/9' },
    };
  }
  return { ok: true, status: 200, text: async () => JSON.stringify(b) };
};
const stub = {
  name: 'stub',
  setup(b) {
    b.onResolve({ filter: /^@forge\/api$/ }, () => ({ path: 'api', namespace: 's' }));
    b.onLoad({ filter: /.*/, namespace: 's' }, () => ({
      contents:
        "export const route=(s,...v)=>s.reduce((a,x,i)=>a+x+(i<v.length?encodeURIComponent(v[i]):''),'');const u={requestJira:(p,i)=>globalThis.__api('jira',p,i),requestConfluence:(p,i)=>globalThis.__api('confluence',p,i)};export default {asUser:()=>u};",
    }));
  },
};
fs.mkdirSync('preview', { recursive: true });
await build({
  entryPoints: ['src/index.js'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: 'preview/server.cjs',
  plugins: [stub],
  logLevel: 'error',
});
const m = createRequire(import.meta.url)('../preview/server.cjs');
test('handler loads', () => assert.equal(typeof m.handler, 'function'));
test('find-injuries from a work item', async () => {
  const r = await m.findInjuries({ issueKey: 'OPS-1' });
  assert.equal(r.strength, 'strong');
  assert.equal(r.reports.length, 5);
  assert.match(r.causes[0].cause, /running machine/);
});
test('find-injuries rejects a bad key', async () => assert.rejects(m.findInjuries({ issueKey: '../x' })));
test('check-procedure finds the page and the gap', async () => {
  const r = await m.checkProcedureAction({ job: 'Replace conveyor belt roller' });
  assert.equal(r.page.title, 'Conveyor roller replacement');
  assert.match(r.neverMentions[0].missing, /cannot start/);
});
test('post-briefing comments on the work item', async () => {
  const r = await m.postBriefingAction({ issueKey: 'OPS-1' });
  assert.equal(r.posted, true);
  const c = calls.at(-1);
  assert.equal(c.method, 'POST');
  assert.match(JSON.stringify(c.body), /Crew briefing/);
});
test('warnings go on the page once, above the old text', async () => {
  const h = (p) => m.handler({ call: { functionKey: 'addWarnings', payload: p }, context: {} }, {});
  await h({ id: '9', job: 'Replace <roller>', gaps: ['machine'], counts: [[48, 60]] });
  assert.match(raw, /48 of 60/);
  assert.match(raw, /&lt;roller&gt;/);
  assert.ok(raw.endsWith('</ol>'));
  const v = version;
  await h({ id: '9', job: 'x', gaps: ['machine'], counts: [[1, 2]] });
  assert.equal(version, v);
});
test('the server answers a search in one small response', async () => {
  const r = await m.handler(
    { call: { functionKey: 'search', payload: { issue: 'OPS-1' } }, context: {} },
    {},
  );
  const b = r.body ?? r;
  assert.equal(b.title, 'Replace conveyor belt roller on line 3');
  assert.equal(b.people.length, 60);
  assert.ok(JSON.stringify(b).length < 60000);
});
test('a page made a moment ago is found, and none is listed twice', async () => {
  const r = await m.handler(
    { call: { functionKey: 'findPages', payload: { job: 'Replace conveyor belt roller' } }, context: {} },
    {},
  );
  const ids = (r.body ?? r).map((p) => p.id);
  assert.deepEqual(ids.sort(), ['7', '9']);
});
