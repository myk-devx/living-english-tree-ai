import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/0001_profiles.sql', import.meta.url), 'utf8');
const revisions = readFileSync(new URL('../migrations/0002_profile_revisions.sql', import.meta.url), 'utf8');
const legacy = `
  CREATE TABLE leaderboard (
    nickname TEXT PRIMARY KEY COLLATE NOCASE,
    score INTEGER NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  INSERT INTO leaderboard (nickname, score, updated_at) VALUES ('GreenOwl', 17, '2026-01-01');
`;
const columns = db => db.prepare('PRAGMA table_info(profiles)').all().map(row => ({ ...row }));
const index = db => db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'profiles_score_idx'").get();

const fresh = new DatabaseSync(':memory:');
const existing = new DatabaseSync(':memory:');
try {
  fresh.exec(schema);
  existing.exec(legacy);
  existing.exec(migration);
  existing.prepare('INSERT INTO profiles (profile_id, nickname, score, state_json) VALUES (?, ?, ?, ?)')
    .run('example-profile', 'BlueOwl', 2, '{"accepted":["Ankara","Japan"]}');
  existing.exec(revisions);
  assert.deepEqual(columns(existing), columns(fresh), 'Fresh and migrated profile columns must match');
  assert.ok(index(fresh));
  assert.ok(index(existing));
  existing.exec(migration);
  existing.exec(schema);
  assert.equal(existing.prepare('SELECT score FROM leaderboard WHERE nickname = ?').get('GreenOwl').score, 17);
  const saved = existing.prepare('SELECT score, state_json FROM profiles WHERE profile_id = ?').get('example-profile');
  assert.equal(saved.score, 2);
  assert.equal(saved.state_json, '{"accepted":["Ankara","Japan"]}');
  assert.equal(existing.prepare('SELECT revision FROM profiles WHERE profile_id = ?').get('example-profile').revision, 0);
} finally {
  fresh.close();
  existing.close();
}
console.log('Profile schema and additive migration checks passed in local SQLite.');
