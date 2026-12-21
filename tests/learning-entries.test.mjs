import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { normalizeLearningEntry } from '../src/learning-entries.js';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const module = readFileSync(new URL('../src/learning-entries.js', import.meta.url), 'utf8');
const inline = html.match(/\/\/ ENTRY-NORMALIZATION-START\n([\s\S]*?)\/\/ ENTRY-NORMALIZATION-END/)?.[1];
assert.equal(inline?.trim(), module.replace(/^export /gm, '').trim());
const browser = {};
vm.runInNewContext(inline + '\nthis.normalize=normalizeLearningEntry;', browser);
for (const value of ['İstanbul', 'Istanbul', 'The Netherlands', 'Netherlands', 'I can speak Turkish and English.', 'Bosnia and Herzegovina']) {
  assert.equal(browser.normalize(value), normalizeLearningEntry(value));
}
assert.equal(normalizeLearningEntry('İstanbul'), normalizeLearningEntry('Istanbul'));
assert.equal(normalizeLearningEntry('The Netherlands'), normalizeLearningEntry('Netherlands'));
assert.equal(normalizeLearningEntry('I can speak Turkish and English.'), 'i can speak turkish and english');
assert.notEqual(normalizeLearningEntry('I can speak Turkish'), normalizeLearningEntry('I cannot speak Turkish'));
assert.equal(normalizeLearningEntry('...'), '');
console.log('Learning entry normalization checks passed.');
