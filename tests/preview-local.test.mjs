import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/preview-local.mjs', import.meta.url));
const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', script], { stdio: ['ignore', 'pipe', 'pipe'] });
let errors = '';
child.stderr.on('data', chunk => { errors += chunk; });
try {
  const output = await Promise.race([
    once(child.stdout, 'data').then(([chunk]) => String(chunk)),
    once(child, 'exit').then(() => { throw Error('Preview exited before starting: ' + errors); })
  ]);
  const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert.ok(url, 'Preview prints its local address');
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Local preview · AI responses are simulated/);
  const check = await fetch(url + '/api/check', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: 'Our class visits the museum in Ankara.' })
  });
  assert.equal(check.status, 200);
  assert.equal((await check.json()).accept, true);
  assert.equal((await fetch(url + '/api/leaderboard')).status, 200);
} finally { child.kill(); }
console.log('Local preview smoke check passed with simulated AI and SQLite.');
