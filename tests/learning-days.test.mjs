import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as days from '../src/learning-days.js';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const inline = html.match(/\/\/ LEARNING-DAYS-START\n([\s\S]*?)\/\/ LEARNING-DAYS-END/)?.[1];
const module = fs.readFileSync(new URL('../src/learning-days.js', import.meta.url), 'utf8');
assert.ok(inline, 'Browser learning-day helpers are missing');
assert.equal(inline.trim(), module.replace(/^export /gm, '').trim(), 'Browser and Worker helpers must match');
const browser = {};
vm.runInNewContext(inline + '\nthis.recordDay=recordDay;this.streakFromDays=streakFromDays;', browser);

assert.equal(days.isDateKey('2024-02-29'), true);
assert.equal(days.isDateKey('2025-02-29'), false);
assert.equal(days.isDateKey('2026-13-01'), false);
assert.equal(days.shiftDay('2024-03-01', -1), '2024-02-29');
assert.equal(days.shiftDay('2026-01-01', -1), '2025-12-31');
assert.deepEqual(days.recordDay(['2026-12-20', 'bad'], '2026-12-20'), ['2026-12-20']);
assert.equal(days.streakFromDays(['2026-12-19', '2026-12-20'], '2026-12-21'), 2);
assert.equal(days.streakFromDays(['2026-12-18', '2026-12-20'], '2026-12-21'), 1);
assert.equal(days.streakFromDays(['2026-12-18'], '2026-12-21'), 0);
const history = Array.from({ length: 100 }, (_, i) => days.shiftDay('2026-12-21', -i));
assert.equal(days.normalizeDays(history).length, 90);
assert.equal(days.streakFromDays(history, '2026-12-21'), 90);
for (const today of ['2024-02-29', '2026-12-21', 'bad']) {
  assert.deepEqual([...browser.recordDay(history, today)], days.recordDay(history, today));
  assert.equal(browser.streakFromDays(history, today), days.streakFromDays(history, today));
}
console.log('Learning-day and streak tests passed.');
