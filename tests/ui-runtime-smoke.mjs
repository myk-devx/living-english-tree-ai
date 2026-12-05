import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)][0]?.[1];
assert.ok(script);
class FakeElement {
  constructor(id=''){this.id=id;this.textContent='';this.value='';this.className='';this.style={};this.dataset={};this.children=[];this.disabled=false;this.onclick=null;this.classList={add(){},remove(){},contains:()=>this.className.includes('trunk')}}
  replaceChildren(...children){this.children=[...children]}
  appendChild(child){this.children.push(child);return child}
  setAttribute(k,v){this[k]=v}
  closest(){return this}
}
class FakeDate extends Date { constructor(...args){super(...(args.length?args:['2026-12-05T12:00:00Z']))} static now(){return new Date('2026-12-05T12:00:00Z').getTime()} }
function launch(seed={}){
  const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);
  const elements=Object.fromEntries(ids.map(id=>[id,new FakeElement(id)]));
  const document={getElementById:id=>elements[id]||(elements[id]=new FakeElement(id)),createElement:tag=>new FakeElement(tag),createElementNS:(_ns,tag)=>new FakeElement(tag),querySelectorAll:selector=>selector==='.branch,.trunk'?[new FakeElement('branch'),new FakeElement('trunk')]:selector==='svg circle'?Array.from({length:7},()=>new FakeElement('circle')):[]};
  const storage=new Map(seed?[["livingEnglishTreeAIv2",JSON.stringify(seed)]]:[]);
  const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  let aiCalls=0;
  const fetch=async(url,opts={})=>{
    if(url==='/api/check'){aiCalls++;const text=JSON.parse(opts.body).text;const accepted=!/moon|cheese/i.test(text);return {ok:true,json:async()=>({score:accepted?92:8,accept:accepted,explanation:accepted?'Relevant to school life.':'Not connected to school life.'})}}
    if(url==='/api/leaderboard'&&opts.method==='POST')return {ok:true,json:async()=>({ok:true})};
    if(url==='/api/leaderboard')return {ok:true,json:async()=>({entries:[{nickname:'GreenOwl7',score:1}]})};
    throw new Error('Unexpected fetch '+url);
  };
  const context={document,localStorage,fetch,console,Date:FakeDate,Math,JSON,confirm:()=>true};
  vm.runInNewContext(script,context);
  return {elements,storage,getAiCalls:()=>aiCalls};
}
const app=launch();
assert.equal(app.elements.count.textContent,0);
assert.match(app.elements.wateringStatus.textContent,/Complete this week/,'new users should be able to water their tree this week');
app.elements.entry.value='Our science class starts at nine.';
await app.elements.submit.onclick();
assert.equal(app.elements.count.textContent,1,'accepted AI entry should grow tree');
assert.equal(app.elements.dynamicBranches.children.length,1,'accepted entry should add a branch');
assert.equal(app.elements.leaves.children.length,1,'accepted entry should add a leaf');
assert.equal(app.elements.entry.value,'','accepted entry should clear input');
assert.ok(app.elements.leaderboardList.children.length>0,'leaderboard should render');
const callsAfterFirst=app.getAiCalls();
app.elements.entry.value='The moon is made of cheese.';
await app.elements.submit.onclick();
assert.equal(app.getAiCalls(),callsAfterFirst+1,'a new entry should be checked once');
const callsAfterRejected=app.getAiCalls();
app.elements.entry.value='The moon is made of cheese.';
await app.elements.submit.onclick();
assert.equal(app.getAiCalls(),callsAfterRejected,'repeating a rejected entry should use its cached review');
const correct=new FakeElement('button');correct.dataset.answer='true';
await app.elements.quizOptions.onclick({target:{closest:()=>correct}});
assert.match(app.elements.quizResult.textContent,/Correct|already.*watered/);
const decayed=launch({accepted:[],health:70,lastWateredWeek:'2026-11-16',lastDecayWeek:'2026-11-16'});
assert.equal(decayed.elements.health.textContent,'40%','tree health should decay 15 points per elapsed calendar week');
assert.match(decayed.elements.wateringStatus.textContent,/Complete this week/,'old watering should not block this week\'s quiz');
console.log('UI runtime tests passed: initialization, fresh weekly quiz, accepted entry/tree growth, rejected-entry review cache, quiz watering, leaderboard rendering, and two-week decay.');
