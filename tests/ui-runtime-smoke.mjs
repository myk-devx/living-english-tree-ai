import assert from 'node:assert/strict';
import { launch } from './helpers/browser.mjs';

const app = launch();
await new Promise(resolve => setImmediate(resolve));
assert.equal(app.get('count').textContent, '0');
assert.match(app.get('wateringStatus').textContent, /4 of 5|at least 4|already/i);
app.get('entry').value = 'Our science class starts at nine.';
await app.get('submit').onclick();
assert.equal(app.get('count').textContent, '1');
assert.equal(app.get('dynamicBranches').children.length, 1);
assert.equal(app.get('leaves').children.length, 1);
assert.equal(app.get('entry').value, '');
assert.ok(app.get('leaderboardList').children.length > 0);
assert.match(app.get('leaderboardList').children[0].textContent, /GreenOwl7/);

const callsBeforeDuplicate = app.aiCalls();
app.get('entry').value = 'Our science class starts at nine';
await app.get('submit').onclick();
assert.match(app.get('result').textContent, /already on your tree/);
assert.equal(app.aiCalls(), callsBeforeDuplicate, 'A punctuation-only duplicate needs no new review');

app.get('entry').value = 'The moon is made of cheese.';
await app.get('submit').onclick();
assert.equal(app.aiCalls(), 2, 'A new rejected entry should be checked once');
assert.match(app.get('result').textContent, /Not accepted/);
const calls = app.aiCalls();
app.get('entry').value = 'The moon is made of cheese.';
await app.get('submit').onclick();
assert.equal(app.aiCalls(), calls, 'A repeated review should be reused');
assert.equal(app.get('count').textContent, '1');

const state = app.context.testApp.state();
state.health = 70;
state.lastWateredWeek = '';
app.context.testApp.render();
for (let i = 0; i < 5; i++) {
  const q = app.context.testApp.bank[state.quiz.questions[state.quiz.index]];
  const correct = app.context.testApp.order(state.quiz, q).indexOf(q.a);
  app.get('quizOptions').children[correct].onclick();
  assert.match(app.get('quizResult').textContent, /Correct/);
  app.get('quizNext').onclick();
}
assert.equal(state.health, 95);
assert.equal(app.get('treeSvg').classList.contains('watering'), true);
assert.equal(app.get('leaves').children.length, 1, 'Quizzes must not add leaves');
assert.equal(app.get('dynamicBranches').children.length, 1, 'Quizzes must not add branches');
state.health = 70;
state.lastDecayWeek = '2026-11-16';
app.context.testApp.decay();
assert.equal(state.health, 46, 'Two elapsed weeks weaken the tree by 24 points');
app.context.testApp.decay();
assert.equal(state.health, 46, 'Decay is applied once');
app.setDate(new Date(2026, 11, 7, 12));
app.runInterval(60000);
assert.equal(state.health, 34, 'An open page applies decay when the week changes');
assert.equal(state.quiz.week, '2026-12-07', 'The new week has a fresh quiz');
assert.equal(state.quiz.finished, false);
assert.equal(state.accepted.length, 1, 'A week change does not add entries');
app.emit('focus');
assert.equal(state.health, 34, 'Repeated refreshes do not apply decay again');
assert.ok(app.storage.size > 0);

const stale = launch();
await new Promise(resolve => setImmediate(resolve));
const oldAnswer = stale.get('quizOptions').children[0];
stale.setDate(new Date(2026, 11, 7, 12));
oldAnswer.onclick();
assert.equal(stale.context.testApp.state().quiz.week, '2026-12-07');
assert.equal(stale.context.testApp.state().quiz.answered, false, 'An old answer is not counted in the new week');
console.log('UI runtime checks passed with simulated browser, AI, and offline profile service.');
