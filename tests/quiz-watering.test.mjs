import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const days = html.match(/\/\/ LEARNING-DAYS-START[\s\S]*?\/\/ LEARNING-DAYS-END/)?.[0];
const order = html.match(/\/\/ QUIZ-ORDER-START[\s\S]*?\/\/ QUIZ-ORDER-END/)?.[0];
const bank = html.match(/const quizBank=\[[\s\S]*?\n\];/)?.[0];
const tree = html.match(/const spots = [\s\S]*?(?=const quizBank=\[)/)?.[0];
const quiz = html.match(/function validQuizState\([\s\S]*?(?=let waterAnimationTimer;)/)?.[0];
const watering = html.match(/let waterAnimationTimer;[\s\S]*?(?=\$\('retrySync'\)\.onclick)/)?.[0];
assert.ok(days && order && bank && tree && quiz && watering);
assert.ok(html.includes('prefers-reduced-motion:reduce'), 'Watering should respect reduced motion');
const addEntry = html.match(/if\(data\.accept\)\{([^}]+)\}/)?.[1];
assert.ok(addEntry?.includes('state.accepted.push'), 'Accepted entries should grow the tree');
assert.ok(!addEntry.includes('state.health'), 'Adding a word should not water the tree');

class Element {
  constructor() {
    this.children = [];
    this.style = {};
    this.attributes = {};
    const classes = new Set();
    this.classList = {
      add: name => classes.add(name),
      remove: name => classes.delete(name),
      contains: name => classes.has(name)
    };
  }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener() {}
  replaceChildren(...children) { this.children = children; }
  appendChild(child) { this.children.push(child); return child; }
  append(...children) { this.children.push(...children); }
  focus() {}
}
const elements = new Map();
const get = id => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
let timer;
let timers = 0;
const week = '2026-12-21';
const context = {
  state: {
    accepted: ['Ankara', 'school club'], reviews: {}, health: 60, streakDays: [],
    lastWateredWeek: '', lastDecayWeek: week,
    quiz: { week, questions: [0, 1, 2, 3, 4], index: 0, correct: 0, answered: false, finished: false }
  },
  document: { createElement: () => new Element(), createElementNS: () => new Element(), querySelectorAll: () => [] },
  $: get,
  weekKey: () => week,
  refreshLearningWeek: () => false,
  todayKey: () => '2026-12-21',
  shuffle: values => values,
  scheduleSync() {},
  clearTimeout() {},
  setTimeout: callback => { timer = callback; return ++timers; }
};
vm.runInNewContext(days + '\n' + order + '\n' + bank + '\n' + tree + '\n' + quiz + '\n' + watering +
  '\nthis.bank=quizBank;this.order=quizOptionOrder;this.answer=answerQuiz;this.render=renderTree;this.finish=finishQuizDisplay;', context);

context.render();
assert.equal(get('leaves').children.length, 2);
assert.equal(get('dynamicBranches').children.length, 2);
const question = context.bank[0];
context.answer(context.order(context.state.quiz, question).indexOf(question.a));
assert.equal(context.state.quiz.correct, 1);
assert.equal(context.state.health, 60, 'An answer alone must not water the tree');
context.render();
assert.equal(get('leaves').children.length, 2);
assert.equal(get('dynamicBranches').children.length, 2);
assert.equal(context.state.accepted.length, 2);

context.state.quiz.correct = 4;
context.finish(true);
assert.equal(context.state.health, 85);
assert.equal(context.state.lastWateredWeek, week);
assert.equal(get('treeSvg').classList.contains('watering'), true);
assert.equal(get('leaves').children.length, 2);
assert.equal(get('dynamicBranches').children.length, 2);
assert.equal(timers, 1);
context.finish(true);
assert.equal(context.state.health, 85, 'A weekly reward cannot be repeated');
assert.equal(timers, 1, 'Repeated results must not animate again');
timer();
assert.equal(get('treeSvg').classList.contains('watering'), false);

context.state.lastWateredWeek = '';
context.state.quiz.correct = 3;
context.finish(true);
assert.equal(context.state.health, 85, 'An unsuccessful quiz must not water the tree');
assert.equal(timers, 1);
context.state.quiz.correct = 5;
context.state.health = 90;
context.finish(false);
assert.equal(context.state.health, 100, 'Health is capped at 100');
assert.equal(timers, 1, 'Restoring a finished quiz must not animate');
console.log('Quiz watering, existing leaves and animation tests passed.');
