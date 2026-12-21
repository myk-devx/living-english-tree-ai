import assert from 'node:assert/strict';
import worker from '../src/worker.js';
const cacheStore = new Map();
globalThis.caches = { default: { async match(req) { return cacheStore.get(req.url)?.clone() || undefined; }, async put(req, response) { cacheStore.set(req.url, response.clone()); }, async delete(req) { return cacheStore.delete(req.url); } } };
let aiCalls = 0;

function request(path, method='GET', body, headers={}) {
  return new Request(`https://example.test${path}`, {
    method,
    headers: body === undefined ? headers : { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
const rows = new Map();
const DB = { prepare(sql) { let args=[]; return {
  bind(...v) { args=v; return this; },
  async all() { return { results:[...rows.values()].sort((a,b)=>b.score-a.score).slice(0,10) }; },
  async run() { const [nickname,score]=args; const key=nickname.toLowerCase(); const old=rows.get(key); rows.set(key,{nickname:old?.nickname??nickname,score:Math.max(old?.score??0,score)}); return { success:true }; }
}; }};
const ASSETS={async fetch(){return new Response('static app',{status:200})}};
const AI={async run(model, opts) { aiCalls++; assert.equal(model,'@cf/ibm-granite/granite-4.0-h-micro'); assert.equal(opts.max_tokens,90); assert.equal(opts.temperature,0); const prompt=opts.messages[1].content; const match=prompt.match(/Entry: (.*)$/s); const text=match ? JSON.parse(match[1]) : ''; const relevant=/science class|timetable|school club/i.test(text); return {response:JSON.stringify({score:relevant?92:8,accept:relevant,explanation:relevant?'Connected to school life.':'This is not connected to school life.'})}; }};
const env={AI,DB,ASSETS};
const health=await worker.fetch(request('/api/health'),env); assert.equal(health.status,200); assert.deepEqual(await health.json(),{ok:true,aiConfigured:true,leaderboardConfigured:true,assetsConfigured:true,profilesConfigured:true});
const good=await worker.fetch(request('/api/check','POST',{text:'Our science class starts at nine.'}),env); assert.equal(good.status,200); const goodData=await good.json(); assert.equal(goodData.accept,true); assert.ok(goodData.explanation.split(/\s+/).length<=8,'AI explanation should be short'); const callsAfterGood=aiCalls; const goodAgain=await worker.fetch(request('/api/check','POST',{text:'Our science class starts at nine.'}),env); assert.equal((await goodAgain.json()).accept,true); assert.equal(aiCalls,callsAfterGood,'same entry should use edge cache instead of another AI call');
const bad=await worker.fetch(request('/api/check','POST',{text:'The moon is made of cheese.'}),env); assert.equal(bad.status,200); assert.equal((await bad.json()).accept,false);
assert.equal((await worker.fetch(request('/api/check','POST',{text:''}),env)).status,400);
assert.equal((await worker.fetch(request('/api/check','POST',{text:'x'.repeat(181)}),env)).status,400);
assert.equal((await worker.fetch(request('/api/check','GET'),env)).status,405);
assert.equal((await worker.fetch(new Request('https://example.test/api/check',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(4100)}),env)).status,413);
assert.equal((await worker.fetch(request('/api/check','POST',{text:'test'},{'content-type':'text/plain'}),env)).status,415);
assert.equal((await worker.fetch(request('/api/leaderboard','POST',{nickname:'X',score:1}),env)).status,400);
assert.equal((await worker.fetch(request('/api/leaderboard','POST',{nickname:'GreenOwl7',score:4}),env)).status,200);
assert.equal((await worker.fetch(request('/api/leaderboard','POST',{nickname:'GreenOwl7',score:2}),env)).status,200);
const board=await worker.fetch(request('/api/leaderboard'),env); assert.equal((await board.json()).entries[0].score,4);
assert.equal((await worker.fetch(request('/api/leaderboard','POST',{nickname:'BluePine3',score:8}),env)).status,200);
const refreshedBoard=await worker.fetch(request('/api/leaderboard'),env); assert.equal((await refreshedBoard.json()).entries[0].nickname,'BluePine3','publishing should invalidate the cached leaderboard');
assert.equal((await worker.fetch(request('/api/not-a-route'),env)).status,404);
const unavailable=await worker.fetch(request('/api/check','POST',{text:'school club'}),{DB,ASSETS}); assert.equal(unavailable.status,503);
console.log('Worker tests passed: health, AI accept/reject, short review, method/body/input validation, unavailable AI, leaderboard create/read/best-score, API 404.');
