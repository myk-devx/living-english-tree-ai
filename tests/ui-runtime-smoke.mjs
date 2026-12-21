import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0]?.[1];
assert.ok(script);

function launch() {
  const elements = new Map();
  class Element {
    constructor(tag = 'div', id = '') {
      this.tag = tag;
      this.id = id;
      this.children = [];
      this.style = {};
      this.attributes = {};
      this.listeners = {};
      this.value = '';
      this.disabled = false;
      this.hidden = false;
      this._text = '';
      this._classes = new Set();
      this.classList = {
        add: (...names) => names.forEach(name => this._classes.add(name)),
        remove: (...names) => names.forEach(name => this._classes.delete(name)),
        contains: name => this._classes.has(name)
      };
    }
    set textContent(value) { this._text = String(value); this.children = []; }
    get textContent() { return this._text + this.children.map(child => child.textContent ?? String(child)).join(''); }
    set className(value) { this._classes = new Set(String(value).split(/\s+/).filter(Boolean)); }
    get className() { return [...this._classes].join(' '); }
    setAttribute(name, value) {
      this.attributes[name] = String(value);
      if (name === 'id') { this.id = String(value); elements.set(this.id, this); }
      if (name === 'class') this.className = value;
    }
    addEventListener(name, listener) { this.listeners[name] = listener; }
    appendChild(child) { this.children.push(child); return child; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = [...children]; }
    querySelectorAll(selector) {
      return this.children.filter(child => selector === 'button' && child.tag === 'button');
    }
    focus() {}
  }
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) elements.set(match[1], new Element('div', match[1]));
  const get = id => {
    if (!elements.has(id)) elements.set(id, new Element('div', id));
    return elements.get(id);
  };
  const document = {
    getElementById: get,
    createElement: tag => new Element(tag),
    createElementNS: (_ns, tag) => new Element(tag),
    createTextNode: text => { const node = new Element('#text'); node.textContent = text; return node; },
    querySelectorAll: () => []
  };
  const storage = new Map();
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  };
  let currentTime = new Date(2026, 11, 5, 12).getTime();
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [currentTime])); }
    static now() { return currentTime; }
  }
  const intervals = new Map();
  const events = new Map();
  let aiCalls = 0;
  const fetch = async (url, options = {}) => {
    const path = String(url);
    if (path.startsWith('/api/profile')) throw Error('Offline profile service');
    if (path === '/api/check') {
      aiCalls++;
      const text = JSON.parse(options.body).text;
      const accept = /science class/i.test(text);
      return { ok: true, json: async () => ({ score: accept ? 92 : 8, accept, explanation: accept ? 'School activity.' : 'Unrelated topic.' }) };
    }
    if (path === '/api/leaderboard') {
      return { ok: true, json: async () => ({ entries: [{ nickname: 'GreenOwl7', score: 1 }] }) };
    }
    throw Error('Unexpected local request');
  };
  const context = {
    document, localStorage, fetch, crypto: webcrypto, Date: FixedDate, console,
    window: { addEventListener: (name, fn) => events.set(name, fn) }, navigator: {}, confirm: () => true,
    setTimeout: () => 1, clearTimeout() {},
    setInterval: (fn, delay) => { intervals.set(delay, fn); return intervals.size; }, clearInterval() {}
  };
  vm.runInNewContext(script + '\nthis.testApp={state:()=>state,bank:quizBank,order:quizOptionOrder,decay:applyWeeklyDecay,render:renderTree};', context);
  return {
    get, context, aiCalls: () => aiCalls, storage,
    setDate: date => { currentTime = date.getTime(); },
    runInterval: delay => intervals.get(delay)?.(),
    emit: name => events.get(name)?.()
  };
}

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
