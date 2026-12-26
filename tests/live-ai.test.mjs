import assert from 'node:assert/strict';

// Run against the local Wrangler process using wrangler.live-ai-test.jsonc.
const url = new URL(process.argv[2] || 'http://127.0.0.1:49368');
assert.equal(url.protocol, 'http:');
assert.equal(url.hostname, '127.0.0.1');
assert.equal(url.pathname, '/');
assert.equal(url.search, '');
assert.equal(url.hash, '');

const health = await fetch(new URL('/api/health', url)).then(response => {
  assert.equal(response.status, 200);
  return response.json();
});
assert.equal(health.aiConfigured, true, 'Start Wrangler with the live AI test configuration.');
assert.equal(health.leaderboardConfigured, false, 'The live AI test must not use a database.');
assert.equal(health.profilesConfigured, false, 'Use the AI-only configuration without a profile database.');
assert.equal(health.assetsConfigured, false, 'Use the dedicated live AI test configuration.');

const cases = [
  { text: 'Our class can take a boat ride on the Bosphorus.', accept: true },
  { text: 'Chocolate cake tastes sweet.', accept: false }
];

let failures = 0;
for (const example of cases) {
  try {
    const response = await fetch(new URL('/api/check', url), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: example.text })
    });
    const result = await response.json();
    assert.equal(response.status, 200, `Worker returned HTTP ${response.status}`);
    assert.ok(Number.isFinite(result.score) && result.score >= 0 && result.score <= 100);
    assert.equal(typeof result.explanation, 'string');
    console.log(JSON.stringify({ text: example.text, ...result }));
    assert.equal(result.accept, example.accept, 'Unexpected relevance decision');
  } catch (error) {
    failures++;
    console.error(`${example.text}: ${error.message}`);
  }
}
if (failures) process.exitCode = 1;
