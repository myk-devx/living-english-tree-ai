import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = new URL(process.argv[2] || 'http://127.0.0.1:8787');
assert.ok(base.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(base.hostname), 'Use the local Worker preview only');
const request = (path, body) => fetch(new URL(path, base), body === undefined ? {} : {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
});
const page = await request('/');
assert.equal(page.status, 200);
const html = await page.text();
assert.match(html, /Living English Tree/);
assert.doesNotMatch(html, /id="leaderboardList"/, 'The local app does not display rankings');
const entry = await request('/api/check', { text: 'Ankara' });
assert.equal(entry.status, 200);
assert.equal((await entry.json()).accept, true);

const id = randomUUID();
const state = {
  accepted: ['Ankara'], streakDays: ['2026-12-21'], health: 76,
  lastWateredWeek: '', lastDecayWeek: '2026-12-21', resetMarker: '',
  quiz: { week: '2026-12-21', questions: [0, 1, 2, 3, 4], index: 0, correct: 0 }
};
const created = await request('/api/profile', { id, nickname: 'LocalOwl', state, revision: null });
assert.equal(created.status, 200);
const profile = (await created.json()).profile;
assert.equal(profile.revision, 1);
const loaded = await request('/api/profile?id=' + encodeURIComponent(id));
assert.equal(loaded.status, 200);
assert.deepEqual((await loaded.json()).profile.state.accepted, ['Ankara']);
assert.equal((await request('/api/profile', { id, nickname: 'LocalOwl', state, revision: 0 })).status, 409);
assert.equal((await request('/api/profile', { id, nickname: 'LocalOwl', state, revision: 1 })).status, 200);
console.log('Local Wrangler Worker and D1 smoke checks passed. No live AI was used.');
