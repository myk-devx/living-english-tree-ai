import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html', import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
assert.ok(scripts.length>0,'No inline app script found');
for (const [i,script] of scripts.entries()) new Function(script);
for (const id of ['entry','submit','quizOptions','saveStatus','retrySync','quizNext','quizResult','streak','dynamicBranches','leaves']) assert.ok(html.includes(`id="${id}"`),`Missing UI element ${id}`);
assert.doesNotMatch(html, /id="(?:leaderboardList|refreshLeaderboard)"|\/api\/leaderboard/, 'The leaderboard is not part of this release');
console.log('UI syntax and required element checks passed.');
