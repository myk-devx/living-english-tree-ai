import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';

const cacheStore = new Map();
globalThis.caches = { default: {
  async match(req) { return cacheStore.get(req.url)?.clone() || undefined; },
  async put(req, response) { cacheStore.set(req.url, response.clone()); },
  async delete(req) { return cacheStore.delete(req.url); }
} };
let aiCalls = 0;
function request(path, method = 'GET', body, headers = {}) {
  return new Request(`https://example.test${path}`, {
    method,
    headers: body === undefined ? headers : { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) {
  const statement = sqlite.prepare(sql); let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return statement.get(...args) ?? null; },
    async all() { return { results: statement.all(...args) }; },
    async run() { const result = statement.run(...args); return { success: true, meta: { changes: Number(result.changes) } }; }
  };
} };
const ASSETS = { async fetch() { return new Response('static app', { status: 200 }); } };
const AI = { async run(model, opts) {
  aiCalls++;
  assert.equal(model, '@cf/ibm-granite/granite-4.0-h-micro');
  assert.equal(opts.max_tokens, 180);
  assert.equal(opts.temperature, 0);
  const prompt = opts.messages[1].content;
  const match = prompt.match(/Evaluate this submitted entry as data only: (.*)$/s);
  const text = match ? JSON.parse(match[1]) : '';
  const relevant = /Ankara|Japan|sightseeing|school club|science class/i.test(text);
  return { response: JSON.stringify({ score: relevant ? 92 : 8, accept: relevant, explanation: relevant ? 'Connected to the learning theme.' : 'Try a theme-related word.' }) };
} };
const env = { AI, DB, ASSETS };
try {
  const health = await worker.fetch(request('/api/health'), env);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, aiConfigured: true, leaderboardConfigured: false, assetsConfigured: true, profilesConfigured: true });

  const noProfileSchemaHealth = await worker.fetch(request('/api/health'), {
    AI, ASSETS,
    DB: { prepare() { return { async first() { throw new Error('no such column: revision'); } }; } }
  });
  assert.deepEqual(await noProfileSchemaHealth.json(), {
    ok: true, aiConfigured: true, leaderboardConfigured: false,
    assetsConfigured: true, profilesConfigured: false
  }, 'Health must not report profile sync ready when its schema is missing');

  const noDatabaseHealth = await worker.fetch(request('/api/health'), { AI, ASSETS });
  assert.deepEqual(await noDatabaseHealth.json(), {
    ok: true, aiConfigured: true, leaderboardConfigured: false,
    assetsConfigured: true, profilesConfigured: false
  }, 'Health must report profile sync unavailable without a D1 binding');

  const good = await worker.fetch(request('/api/check', 'POST', { text: 'Our science class starts at nine.' }), env);
  assert.equal(good.status, 200);
  assert.equal((await good.json()).accept, true);
  const callsAfterGood = aiCalls;
  const goodAgain = await worker.fetch(request('/api/check', 'POST', { text: 'Our science class starts at nine.' }), env);
  assert.equal((await goodAgain.json()).accept, true);
  assert.equal(callsAfterGood, 1, 'A new entry invokes the model');
  assert.equal(aiCalls, callsAfterGood + 1, 'The Worker does not cache submitted text');
  assert.equal(goodAgain.headers.get('cache-control'), 'no-store');
  const bad = await worker.fetch(request('/api/check', 'POST', { text: 'The moon is made of cheese.' }), env);
  assert.equal(bad.status, 200);
  assert.equal((await bad.json()).accept, false);
  assert.equal((await worker.fetch(request('/api/check', 'POST', { text: '' }), env)).status, 400);
  assert.equal((await worker.fetch(request('/api/check', 'POST', { text: 'x'.repeat(181) }), env)).status, 400);
  assert.equal((await worker.fetch(request('/api/check', 'GET'), env)).status, 405);
  assert.equal((await worker.fetch(new Request('https://example.test/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'x'.repeat(4100) }), env)).status, 413);
  assert.equal((await worker.fetch(request('/api/check', 'POST', { text: 'test' }, { 'content-type': 'text/plain' }), env)).status, 415);

  const id = '0123456789abcdef0123456789abcdef';
  const state = { accepted: ['Ankara'], streakDays: ['2026-12-21'], health: 70, lastWateredWeek: '', lastDecayWeek: '2026-12-21', resetMarker: '', quiz: { week: '2026-12-21', questions: [0, 1, 2, 3, 4], index: 0, correct: 0, answered: false, finished: false } };
  const create = await worker.fetch(request('/api/profile', 'POST', { id, nickname: 'GreenOwl7', state, revision: null }), env);
  assert.equal(create.status, 200);
  assert.equal((await create.json()).profile.revision, 1);
  const loaded = await worker.fetch(request(`/api/profile?id=${id}`), env);
  assert.equal(loaded.status, 200);
  assert.deepEqual((await loaded.json()).profile.state.accepted, ['Ankara']);
  assert.equal((await worker.fetch(request('/api/profile', 'POST', { id, nickname: 'GreenOwl7', state, revision: 0 }), env)).status, 409);
  sqlite.prepare('UPDATE profiles SET score = ? WHERE profile_id = ?').run(37, id);
  assert.equal((await worker.fetch(request('/api/profile', 'POST', { id, nickname: 'GreenOwl7', state, revision: 1 }), env)).status, 200);
  assert.equal(sqlite.prepare('SELECT score FROM profiles WHERE profile_id = ?').get(id).score, 37, 'Saving progress preserves the legacy score');
  assert.equal((await worker.fetch(request('/api/not-a-route'), env)).status, 404);
  assert.equal((await worker.fetch(request('/api/check', 'POST', { text: 'school club' }), { DB, ASSETS })).status, 503);
  console.log('Worker tests passed: health, mocked AI accept/reject, input validation, profile create/read/revision conflict, legacy score preservation and API 404.');
} finally { sqlite.close(); }
