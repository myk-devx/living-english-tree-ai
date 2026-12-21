import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const days = html.match(/\/\/ LEARNING-DAYS-START[\s\S]*?\/\/ LEARNING-DAYS-END/)?.[0];
const practice = html.match(/\/\/ QUIZ-PRACTICE-START[\s\S]*?\/\/ QUIZ-PRACTICE-END/)?.[0];
const bank = html.match(/const quizBank=\[[\s\S]*?\n\];/)?.[0];
const helpers = html.match(/\/\/ QUIZ-ORDER-START[\s\S]*?\/\/ QUIZ-ORDER-END/)?.[0];
const quiz = html.match(/function renderQuiz\(\)[\s\S]*?(?=function finishQuizDisplay\()/)?.[0];
assert.ok(bank && helpers && quiz, 'Quiz code must be present');

class Element {
  constructor() {
    this.children = [];
    this.className = '';
    this.classList = { add: name => { this.className += ' ' + name; } };
  }
  replaceChildren() { this.children = []; }
  appendChild(child) { this.children.push(child); }
  querySelectorAll() { return this.children; }
  setAttribute(name, value) { this[name] = value; }
  focus() {}
}

const elements = new Map();
const getElement = id => {
  if (!elements.has(id)) elements.set(id, new Element());
  return elements.get(id);
};
const context = {
  state: {},
  document: { createElement: () => new Element() },
  $: getElement,
  renderTree: () => {},
  todayKey: () => '2026-12-21',
  weekKey: () => '2026-12-21',
  scheduleSync: () => {}
};
vm.runInNewContext(days + '\n' + practice + '\n' + bank + '\n' + helpers + '\n' + quiz +
  '\nthis.bank=quizBank;this.order=optionOrder;this.render=renderQuiz;this.answer=answerQuiz;', context);

const positions = [0, 0, 0, 0];
for (let week = 0; week < 95; week++) {
  const date = new Date(Date.UTC(2025, 0, 5 + week * 7)).toISOString().slice(0, 10);
  for (let index = 0; index < context.bank.length; index++) {
    const question = context.bank[index];
    const order = context.order(date, question.q, question.o.length);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
    assert.deepEqual([...order], [...context.order(date, question.q, question.o.length)]);
    const correct = order.indexOf(question.a);
    positions[correct]++;
    for (const selected of [correct, (correct + 1) % 4]) {
      context.state.quiz = { week: date, questions: [index], index: 0, correct: 0, answered: false, finished: false };
      context.render();
      const buttons = getElement('quizOptions').children;
      assert.equal(buttons.length, 4);
      assert.equal(buttons[selected].textContent, String.fromCharCode(65 + selected) + '. ' + question.o[order[selected]]);
      context.answer(selected, buttons[selected]);
      const updatedButtons = getElement('quizOptions').children;
      assert.equal(context.state.quiz.correct, selected === correct ? 1 : 0);
      assert.ok(updatedButtons[correct].className.includes('correct'));
      if (selected !== correct) assert.ok(updatedButtons[selected].className.includes('wrong'));
    }
  }
}
assert.ok(positions.every(count => count > 0), 'Correct answers should appear in every position');
console.log('Quiz option order passed for 95 weeks and ' + context.bank.length + ' questions.');
