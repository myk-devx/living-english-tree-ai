import assert from 'node:assert/strict';
import worker from '../src/worker.js';

let calls = 0;
let submitted = '';
const AI = {
  async run(model, options) {
    calls++;
    assert.match(options.messages[0].content, /Official TYMM examples:/);
    assert.match(options.messages[0].content, /Supplementary examples, not an official list:/);
    submitted = options.messages[1].content;
    const relevant = submitted.includes('Bosphorus');
    return {
      response: JSON.stringify({
        score: relevant ? 92 : 8,
        accept: relevant,
        explanation: relevant ? 'A tourist activity.' : 'Unrelated to School Life.'
      })
    };
  }
};
async function check(text, ai = AI) {
  const response = await worker.fetch(
    new Request('https://example.test/api/check', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text })
    }),
    { AI: ai }
  );
  return { status: response.status, body: await response.json() };
}

const exact = await check('Ankara');
assert.equal(exact.status, 200);
assert.equal(exact.body.accept, true);
assert.equal(calls, 0, 'An exact official example needs no model call');

// Curated supplementary city names must not depend on the model's judgement.
for (const city of ['Prague', 'Kiev', 'Kyiv', 'Copenhagen', 'Bucharest', 'Moscow', 'Reykjavik', 'Turkish Republic of Northern Cyprus', 'fjords', 'historical ruins', 'tourist spots', 'fascinating', 'be famous for']) {
  const cityResult = await check(city);
  assert.equal(cityResult.status, 200, city);
  assert.equal(cityResult.body.accept, true, city);
  assert.equal(cityResult.body.score, 100, city);
}
assert.equal(calls, 0, 'Known supplementary vocabulary must bypass the model');

// Clear, unambiguous typos should be corrected before AI evaluation.
for (const [misspelling, expected] of [
  ['Copenhagn', 'Copenhagen'],
  ['historcal ruins', 'historical ruins'],
  ['fascinatng', 'fascinating'],
  ['Bucharestt', 'Bucharest']
]) {
  const corrected = await check(misspelling);
  assert.equal(corrected.status, 200, misspelling);
  assert.equal(corrected.body.accept, true, misspelling);
  assert.equal(corrected.body.typoFixed, true, misspelling);
  assert.equal(corrected.body.correctedText, expected, misspelling);
}
assert.equal(calls, 0, 'Clear curriculum typos should not require an AI call');

const phrase = await check('Our class can take a boat ride on the Bosphorus.');
assert.equal(phrase.status, 200);
assert.equal(phrase.body.accept, true);
assert.match(submitted, /Bosphorus/);
assert.equal(calls, 1);

const unrelated = await check('Chocolate cake tastes sweet.');
assert.equal(unrelated.status, 200);
assert.equal(unrelated.body.accept, false);
assert.equal(calls, 2);

const offline = await check('A student is visiting the Bosphorus.', {
  async run() { throw Error('Model unavailable'); }
});
assert.ok(offline.status >= 500, 'A model outage should not be treated as a verdict');
console.log('Curriculum relevance checks passed with a mocked AI service.');
