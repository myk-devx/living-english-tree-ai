import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const html = fs.readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0]?.[1];
assert.ok(script);

export function launch({ storage = new Map(), profileFetch = null, confirmChoice = () => true } = {}) {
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
    if (path.startsWith('/api/profile')) {
      if (profileFetch) return profileFetch(path, options);
      throw Error('Offline profile service');
    }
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
    window: { addEventListener: (name, fn) => events.set(name, fn) }, navigator: {}, confirm: confirmChoice,
    setTimeout: () => 1, clearTimeout() {},
    setInterval: (fn, delay) => { intervals.set(delay, fn); return intervals.size; }, clearInterval() {}
  };
  vm.runInNewContext(script + '\nthis.testApp={state:()=>state,bank:quizBank,order:quizOptionOrder,decay:applyWeeklyDecay,render:renderTree,sync:syncProfile,refresh:refreshOnlineProfile,load:loadProfile,create:createNewProfile,schedule:scheduleSync,conflict:()=>syncConflict,revision:()=>syncRevision,loading:()=>profileLoading};', context);
  return {
    get, context, aiCalls: () => aiCalls, storage,
    setDate: date => { currentTime = date.getTime(); },
    runInterval: delay => intervals.get(delay)?.(),
    emit: name => events.get(name)?.()
  };
}
