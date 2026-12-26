import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { learningSnapshot, sameLearningProgress, mergeLearningProgress, mergeProfileNickname } from '../src/learning-sync.js';
import worker from '../src/worker.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const module = readFileSync(new URL('../src/learning-sync.js', import.meta.url), 'utf8');
const inline = html.match(/\/\/ LEARNING-SYNC-START\n([\s\S]*?)\/\/ LEARNING-SYNC-END/)?.[1];
assert.equal(inline?.trim(), module.replace(/^import .*\n/, '').replace(/^export /gm, '').trim(), 'Browser and module helpers must match');

const base = {
  accepted: ['Ankara'], streakDays: ['2026-12-21'], health: 70,
  lastWateredWeek: '', lastDecayWeek: '2026-12-21', resetMarker: '',
  quiz: { week: '2026-12-21', questions: [0, 1, 2, 3, 4], index: 0, correct: 0, answered: false, finished: false }
};
const local = structuredClone(base), remote = structuredClone(base);
local.accepted.push('Japan'); local.streakDays.push('2026-12-22');
remote.accepted.push('Sightseeing'); remote.health = 95; remote.lastWateredWeek = '2026-12-21';
remote.quiz.index = 3; remote.quiz.answered = true; remote.quiz.selected = 2; remote.quiz.correct = 3;
const merged = mergeLearningProgress(base, local, remote).state;
assert.deepEqual(merged.accepted, ['Ankara', 'Sightseeing', 'Japan']);
assert.deepEqual(merged.streakDays, ['2026-12-21', '2026-12-22']);
assert.equal(merged.health, 95);
assert.equal(merged.quiz.index, 3);
assert.equal(sameLearningProgress(base, learningSnapshot(base)), true);
assert.equal(mergeLearningProgress(null, local, remote).conflict, true);
assert.equal(mergeLearningProgress(base, { ...local, resetMarker: 'new-tree' }, remote).conflict, true);
assert.equal(mergeLearningProgress(base, base, { ...remote, resetMarker: 'new-tree' }).state.resetMarker, 'new-tree');
assert.deepEqual(mergeProfileNickname('Owl', 'Owl', 'Pine'), { value: 'Pine' });
assert.equal(mergeProfileNickname('Owl', 'Pine', 'Birch').conflict, true);

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) {
  const statement = sqlite.prepare(sql);
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return statement.get(...args) ?? null; },
    async run() { const result = statement.run(...args); return { meta: { changes: Number(result.changes) } }; }
  };
} };
const id = '0123456789abcdef0123456789abcdef';
const send = async (state, revision) => worker.fetch(new Request('https://example.test/api/profile', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ id, nickname: 'GreenOwl', state, revision })
}), { DB });
const load = async () => {
  const response = await worker.fetch(new Request('https://example.test/api/profile?id=' + id), { DB });
  assert.equal(response.status, 200);
  return (await response.json()).profile;
};
try {
  const created = await send(base, null);
  assert.equal(created.status, 200);
  assert.equal((await created.json()).profile.revision, 1);
  const results = await Promise.all([send(local, 1), send(remote, 1)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const saved = await load();
  assert.equal(saved.revision, 2);
  const reconciled = mergeLearningProgress(base, local, saved.state).state;
  assert.ok(reconciled.accepted.includes('Japan'));
  assert.equal((await send(reconciled, saved.revision)).status, 200);
  assert.equal((await load()).revision, 3);
  assert.equal((await send(base, null)).status, 409, 'A new copy cannot replace an existing profile');
  const reset = { ...base, accepted: [], resetMarker: 'new-tree' };
  assert.equal((await send(reset, 3)).status, 200);
  assert.equal((await load()).state.resetMarker, 'new-tree');
} finally { sqlite.close(); }
console.log('Learning reconciliation and profile revision checks passed with local SQLite.');
