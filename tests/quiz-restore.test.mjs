import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { normalizeQuizProgress } from '../src/quiz-progress.js';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const days = html.match(/\/\/ LEARNING-DAYS-START[\s\S]*?\/\/ LEARNING-DAYS-END/)?.[0];
const practice = html.match(/\/\/ QUIZ-PRACTICE-START[\s\S]*?\/\/ QUIZ-PRACTICE-END/)?.[0];
const bank = html.match(/const quizBank=\[[\s\S]*?\n\];/)?.[0];
const order = html.match(/\/\/ QUIZ-ORDER-START[\s\S]*?\/\/ QUIZ-ORDER-END/)?.[0];
const functions = html.match(/function validQuizState\([\s\S]*?(?=function finishQuizDisplay\()/)?.[0];
const next = html.match(/\$\('quizNext'\)\.onclick=[\s\S]*?\n\};/)?.[0];
assert.ok(bank && order && functions && next);

class Element {
  constructor() {
    this.children = [];
    this.className = '';
    this.classList = { add: name => { this.className += ' ' + name; } };
  }
  replaceChildren() { this.children = []; }
  appendChild(child) { this.children.push(child); }
  setAttribute(name, value) { this[name] = value; }
  focus() {}
}
const elements = new Map();
const getElement = id => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
const week = '2026-12-21';
const context = {
  state: { quiz: {}, lastWateredWeek: '' },
  document: { createElement: () => new Element() },
  $: getElement,
  renderTree: () => {},
  todayKey: () => '2026-12-21',
  weekKey: () => week,
  shuffle: items => items,
  scheduleSync: () => {},
  finishQuizDisplay: () => { context.finished = true; }
};
vm.runInNewContext(days + '\n' + practice + '\n' + bank + '\n' + order + '\n' + functions + '\n' + next +
  '\nthis.bank=quizBank;this.order=quizOptionOrder;this.setup=setupQuiz;this.answer=answerQuiz;', context);

const base = { week, questions: [0, 1, 2, 3, 4], index: 1, correct: 1, answered: false, finished: false };
for (const correctAnswer of [true, false]) {
  context.state.quiz = { ...base };
  context.setup();
  const question = context.bank[1];
  const correctPosition = context.order(context.state.quiz, question).indexOf(question.a);
  const selected = correctAnswer ? correctPosition : (correctPosition + 1) % 4;
  context.answer(selected);
  const expectedScore = correctAnswer ? 2 : 1;
  assert.equal(context.state.quiz.correct, expectedScore);
  context.state.quiz = normalizeQuizProgress(JSON.parse(JSON.stringify(context.state.quiz)));
  context.setup();
  assert.equal(context.state.quiz.selected, selected);
  assert.equal(context.state.quiz.correct, expectedScore);
  assert.equal(getElement('quizNext').disabled, false);
  assert.ok(getElement('quizOptions').children[correctPosition].className.includes('correct'));
  if (!correctAnswer) assert.ok(getElement('quizOptions').children[selected].className.includes('wrong'));
  context.answer(selected);
  assert.equal(context.state.quiz.correct, expectedScore, 'restored answer must not be counted twice');
  getElement('quizNext').onclick();
  assert.equal(context.state.quiz.index, 2);
  assert.equal(context.state.quiz.selected, null);
}
context.state.quiz = normalizeQuizProgress({ ...base, answered: true, correct: 2 });
context.setup();
assert.equal(context.state.quiz.unrecorded, true);
assert.equal(context.state.quiz.correct, 1);
assert.equal(getElement('quizNext').disabled, false);
getElement('quizNext').onclick();
assert.equal(context.state.quiz.index, 2);
assert.equal(context.state.quiz.unrecorded, undefined);

context.state.quiz = { ...base, questions: [0, 0, 1, 2, 3] };
context.setup();
assert.equal(context.state.quiz.index, 0);
assert.equal(new Set(context.state.quiz.questions).size, 5);
assert.deepEqual(normalizeQuizProgress(null).questions, []);
assert.deepEqual(normalizeQuizProgress({ questions: [0, 0, 40, -1, 2] }).questions, [0, 2]);
assert.equal(normalizeQuizProgress({ ...base, answered: true, selected: 9 }).unrecorded, true);
console.log('Quiz restoration tests passed for saved answers, legacy saves and invalid progress.');
