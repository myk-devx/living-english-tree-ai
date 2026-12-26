import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { launch } from './helpers/browser.mjs';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) {
  const statement = sqlite.prepare(sql);
  let args = [];
  return {
    bind(...values) { args = values; return this; },
    async first() { return statement.get(...args) ?? null; },
    async run() { return { meta: { changes: Number(statement.run(...args).changes) } }; }
  };
} };
let offline = false, delayedPost = null;
const profileFetch = async (path, options) => {
  if (offline) throw Error('Offline');
  const response = await worker.fetch(new Request('https://example.test' + path, options), { DB });
  if (options.method === 'POST' && delayedPost) {
    const wait = delayedPost;
    delayedPost = null;
    await wait;
  }
  return response;
};
async function ready(app) {
  for (let i = 0; i < 100 && app.context.testApp.loading(); i++) await new Promise(resolve => setImmediate(resolve));
  assert.equal(app.context.testApp.loading(), false, 'Profile initialization completed');
}
async function add(app, text) {
  app.get('entry').value = text;
  await app.get('submit').onclick();
  assert.equal(app.get('entry').value, '');
}
const entries = app => [...app.context.testApp.state().accepted];
function storedEntries(app) {
  const saved = JSON.parse(app.storage.get('livingEnglishTreeProfileV3'));
  const row = sqlite.prepare('SELECT state_json FROM profiles WHERE profile_id = ?').get(saved.profileId);
  return JSON.parse(row.state_json).accepted;
}

try {
  const a = launch({ profileFetch });
  await ready(a);
  await a.context.testApp.sync();
  assert.equal(a.context.testApp.revision(), 1);
  const b = launch({ storage: new Map(a.storage), profileFetch });
  await ready(b);
  await add(a, 'Science class starts at nine.');
  await add(b, 'Our science class meets on Monday.');
  await a.context.testApp.sync();
  await b.context.testApp.sync();
  assert.deepEqual(new Set(entries(b)), new Set(['Science class starts at nine.', 'Our science class meets on Monday.']));
  await b.context.testApp.sync();
  assert.deepEqual(new Set(storedEntries(b)), new Set(entries(b)), 'Combined entries are saved in SQLite');
  await a.context.testApp.refresh();
  assert.equal(entries(a).length, 2, 'A device refreshes after another device saves');

  await a.get('reset').onclick();
  await a.context.testApp.sync();
  await add(b, 'Science class visits Ankara.');
  await b.context.testApp.sync();
  assert.ok(b.context.testApp.conflict(), 'A concurrent reset requires a choice');
  assert.equal(b.get('combineProgress').hidden, true, 'A reset is not silently combined');
  assert.equal(entries(b).length, 3, 'The local copy is retained until a choice is made');
  b.get('keepOnline').onclick();
  assert.equal(entries(b).length, 0);

  offline = true;
  await add(b, 'Science class studies Japan.');
  await b.context.testApp.sync();
  const c = launch({ storage: new Map(b.storage), profileFetch });
  await ready(c);
  assert.deepEqual(entries(c), ['Science class studies Japan.'], 'Offline progress survives a reload');
  offline = false;
  await c.context.testApp.sync();
  assert.equal(c.context.testApp.conflict(), null);
  assert.ok(c.context.testApp.revision() > 0);
  assert.deepEqual(storedEntries(c), ['Science class studies Japan.']);

  await add(c, 'Science class visits Rome.');
  let release;
  delayedPost = new Promise(resolve => { release = resolve; });
  const saving = c.context.testApp.sync();
  await add(c, 'Science class visits Paris.');
  release();
  await saving;
  await c.context.testApp.sync();
  assert.ok(entries(c).includes('Science class visits Paris.'), 'Edits during a save are retained');
  assert.deepEqual(new Set(storedEntries(c)), new Set(entries(c)), 'The follow-up save includes edits made during the first save');

  const legacyStorage = new Map(c.storage);
  const saved = JSON.parse(legacyStorage.get('livingEnglishTreeProfileV3'));
  delete saved.sync;
  saved.state.accepted.push('Science class studies Canada.');
  legacyStorage.set('livingEnglishTreeProfileV3', JSON.stringify(saved));
  const legacy = launch({ storage: legacyStorage, profileFetch });
  await ready(legacy);
  assert.ok(legacy.context.testApp.conflict(), 'Unknown legacy copies require a choice');
  assert.equal(legacy.get('combineProgress').hidden, false);
  legacy.get('combineProgress').onclick();
  await legacy.context.testApp.sync();
  assert.ok(entries(legacy).includes('Science class studies Canada.'));
  assert.ok(entries(legacy).includes('Science class visits Paris.'));
  assert.deepEqual(new Set(storedEntries(legacy)), new Set(entries(legacy)));
} finally { sqlite.close(); }
console.log('Two-device, reset-conflict and offline-reload UI checks passed with a local Worker and SQLite.');
