'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { runFootballDemo } = require('../scripts/replay-football-match.js');
const bundle = require('../sports-replay-demo.json');

test('browser replay fixture matches the generated contract', () => assert.deepEqual(bundle, runFootballDemo()));

function boot(search, load = async () => ({ ok:true, json: async () => bundle })) {
  const element = () => {
    const on = new Map();
    return { on, dataset:{}, textContent:'', value:'', open:false,
      addEventListener: (event, fn) => on.set(event, fn), setAttribute(){}, append(){}, replaceChildren(){},
      showModal(){ this.open=true; }, close(){ this.open=false; on.get('close')?.(); } };
  };
  const nodes = new Map(), clicks=[], timers=new Map(); let timerId=0, fetches=0;
  const node = css => { if(!nodes.has(css)) nodes.set(css,element()); return nodes.get(css); };
  const document = {
    querySelector:node, querySelectorAll:()=>[], createElementNS:element,
    addEventListener: (event, handler)=>{ if(event==='click')clicks.push(handler); }
  };
  const env = vm.createContext({
    document, window:{}, location:{search}, URLSearchParams, localStorage:{getItem:()=>null},
    fetch: url=> { assert.equal(url,'./sports-replay-demo.json'); fetches++; return load(); },
    setTimeout: fn=> { timers.set(++timerId,fn); return timerId; }, clearTimeout: id=>timers.delete(id)
  });
  for(const name of ['demo-data.js','app.js'])vm.runInContext(readFileSync(new URL('../'+name,'file://'+__filename),'utf8'),env);
  return { node, timers, fetches:()=>fetches,
    click(i){ for(const handler of clicks)handler({target:{closest: css=>css==='[data-match]'?{dataset:{match:String(i)}}:null}}); },
    tick(){const [id,fn]=timers.entries().next().value;timers.delete(id);fn();}
  };
}
const flushed = () => new Promise(resolve=>setImmediate(resolve));

test('actual modal script plays the opt-in fixture, never showing stale odds',async()=>{
  const ui=boot('?sportsReplay=1');
  ui.click(0);
  await flushed();
  assert.match(ui.node('#match-meta').textContent,/Scheduled.*2\.05.*Confirmed \/ Projected/);
  ui.tick();
  assert.match(ui.node('#match-meta').textContent,/Waiting for live odds/);
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  ui.tick();ui.tick();
  assert.match(ui.node('#match-meta').textContent,/Odds suspended/);
  ui.tick();
  assert.match(ui.node('#match-meta').textContent,/Feed interrupted; odds hidden/);
  assert.doesNotMatch(ui.node('#match-meta').textContent,/1\.70/);
  ui.tick();ui.tick();
  assert.match(ui.node('#match-meta').textContent,/Full time.*Odds closed/);
  assert.equal(ui.timers.size,0);
});
test('normal route, other matches, and cancelled requests cannot show replay data',async()=>{
  const standard=boot('');
  standard.click(0);
  await flushed();
  assert.equal(standard.fetches(),0);
  assert.equal(standard.node('#match-score').textContent,'2 : 1');
  let resolve;
  const ui=boot('?sportsReplay=1',()=>new Promise(r=>{resolve=r;}));
  ui.click(0);
  ui.node('#match-dialog').close();
  ui.click(1);
  resolve({ok:true,json:async()=>bundle});
  await flushed();
  assert.match(ui.node('#match-meta').textContent,/Basketball/);
  assert.equal(ui.timers.size,0);
});
test('bad or missing static data leaves a banner rather than a fake result',async()=>{
  const bad=boot('?sportsReplay=1',async()=>({ok:true,json:async()=>({...bundle,matchKey:'wrong'})}));
  bad.click(0);
  await flushed();
  assert.match(bad.node('#match-meta').textContent,/unavailable/);
  assert.equal(bad.node('#match-score').textContent,'–');
});
