import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as practice from '../src/quiz-practice.js';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const inline = html.match(/\/\/ QUIZ-PRACTICE-START\n([\s\S]*?)\/\/ QUIZ-PRACTICE-END/)?.[1];
const module = fs.readFileSync(new URL('../src/quiz-practice.js', import.meta.url), 'utf8');
assert.ok(inline);
assert.equal(inline.trim(), module.replace(/^import .*;\n/m, '').replace(/^export /gm, '').trim());

assert.deepEqual(practice.normalizeQuizPractice({ 0: '2026-12-21', 40: '2026-12-21', 2: '2026-02-30', x: '2026-12-21' }), { 0: '2026-12-21' });
assert.deepEqual(practice.recordQuizPractice({ 1: '2026-12-21' }, 1, '2026-12-20'), { 1: '2026-12-21' });
assert.deepEqual(practice.recordQuizPractice({}, 2, '2026-12-21'), { 2: '2026-12-21' });
assert.equal(practice.quizLeafHealth('2026-12-14', '2026-12-21'), 88);
assert.equal(practice.quizLeafHealth('2026-12-21', '2026-12-21'), 100);
assert.equal(practice.quizLeafHealth('2020-01-01', '2026-12-21'), 0);
assert.equal(practice.quizLeafHealth('bad', '2026-12-21'), 0);

const days = html.match(/\/\/ LEARNING-DAYS-START[\s\S]*?\/\/ LEARNING-DAYS-END/)?.[0];
const bank = html.match(/const quizBank=\[[\s\S]*?\n\];/)?.[0];
const tree = html.match(/const spots = [\s\S]*?(?=const quizBank=\[)/)?.[0];
assert.ok(days && bank && tree);
class Element {
  constructor() {
    this.children = [];
    this.style = {};
    this.attributes = {};
    this.listeners = {};
    this.classList = { add() {}, remove() {} };
  }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(key, fn) { this.listeners[key] = fn; }
  replaceChildren(...children) { this.children = children; }
  appendChild(child) { this.children.push(child); return child; }
  append(...children) { this.children.push(...children); }
}
const elements = new Map();
const get = id => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
const context = {
  state: { accepted: ['Ankara'], health: 100, streakDays: [], quizPractice: { 0: '2026-11-23' }, reviews: {} },
  document: { createElement: () => new Element(), createElementNS: () => new Element(), querySelectorAll: () => [] },
  $: get,
  todayKey: () => '2026-12-21',
  scheduleSync: () => {}
};
vm.runInNewContext(days + '\n' + inline + '\n' + bank + '\n' + tree + '\nthis.render=renderTree;this.bank=quizBank;', context);
assert.equal(context.bank.length, 40, 'Practice storage must match the question bank');
for (const question of context.bank) {
  assert.equal(question.o.length, 4);
  assert.equal(new Set(question.o).size, 4);
  assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < 4);
  assert.ok(question.q && question.why);
}
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Page IDs should be unique');
assert.ok(html.includes('href="#practice"') && html.includes('@media(max-width:760px)'));
context.render();
assert.equal(get('count').textContent, 2);
const quizLeaf = get('leaves').children.find(el => el.attributes.id === 'quiz-leaf-0');
assert.ok(quizLeaf, 'A practiced question should grow a leaf');
quizLeaf.listeners.click();
assert.match(get('leafDetail').children[0].textContent, /Quiz leaf/);
assert.match(get('leafDetail').children[2].textContent, /Ankara/);
assert.match(get('leafDetail').children[3].textContent, /refresh/);
const wordLeaf = get('leaves').children.find(el => el.attributes.id === 'leaf-index-0');
assert.ok(wordLeaf, 'Word leaves remain available');
wordLeaf.listeners.click();
assert.equal(get('leafDetail').children[1].textContent, 'Ankara');
console.log('Quiz practice, tree leaves and fading tests passed.');
