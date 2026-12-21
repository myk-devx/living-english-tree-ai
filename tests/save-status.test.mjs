import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const save = html.match(/function saveLocal\([\s\S]*?(?=function applyWeeklyDecay\()/)?.[0];
const sync = html.match(/function scheduleSync\([\s\S]*?(?=function setProfileLabel\()/)?.[0];
assert.ok(save && sync);
const elements = new Map();
const get = id => {
  if (!elements.has(id)) elements.set(id, { textContent: '', hidden: true, className: '' });
  return elements.get(id);
};
let storageFails = false;
let onlineFails = false;
let timer;
const context = {
  $: get,
  localStorage: { setItem() { if (storageFails) throw Error('Storage unavailable'); } },
  apiProfile: async () => { if (onlineFails) throw Error('Offline'); },
  setTimeout: callback => { timer = callback; return 1; },
  clearTimeout() {}
};
vm.runInNewContext(
  "let profileId='example',nickname='Learner',state={},STORAGE_KEY='test',lastLocalSaveOk=false,isSyncing=false,pendingSync=false,syncTimer;\n" +
  save + '\n' + sync + '\nthis.save=saveLocal;this.schedule=scheduleSync;this.sync=syncProfile;',
  context
);
context.schedule();
assert.match(get('saveStatus').textContent, /saved on this device/);
await timer();
assert.match(get('saveStatus').textContent, /saved online/);
onlineFails = true;
context.schedule();
await timer();
assert.match(get('saveStatus').textContent, /Online saving failed/);
assert.equal(get('retrySync').hidden, false);
storageFails = true;
context.schedule();
await timer();
assert.match(get('saveStatus').textContent, /Keep this page open/);
storageFails = false;
onlineFails = false;
await context.sync();
assert.equal(get('retrySync').hidden, true);
assert.match(get('saveStatus').textContent, /saved online/);
console.log('Local save status and simulated online retry tests passed.');
