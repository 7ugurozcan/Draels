'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { runFootballDemo } = require('../scripts/replay-football-match.js');
const bundle = require('../sports-replay-demo.json');
const timeline = require('../sports-timeline-demo.json');

test('browser replay fixture matches the generated contract', () => assert.deepEqual(bundle, runFootballDemo()));

function boot(search, load = async () => ({ ok:true, json: async () => bundle }), expectedUrl='./sports-replay-demo.json') {
  const element = () => {
    const on = new Map();
    return { on, attrs:{}, children:[], style:{}, classList:{toggle(){}}, dataset:{}, textContent:'', value:'', open:false,
      addEventListener: (event, fn) => on.set(event, fn), setAttribute(k,v){this.attrs[k]=v;}, append(...n){this.children.push(...n);}, replaceChildren(){this.children=[];}, before(n){this.beforeNode=n;(this.beforeNodes??=[]).push(n);}, after(n){this.afterNode=n;}, remove(){this.removed=true;},
      showModal(){ this.open=true; }, close(){ this.open=false; on.get('close')?.(); } };
  };
  const nodes = new Map(), clicks=[], timers=new Map(); let timerId=0, fetches=0;
  const node = css => { if(!nodes.has(css)) nodes.set(css,element()); return nodes.get(css); };
  const document = {
    querySelector:node, querySelectorAll:()=>[], createElementNS:element, createElement:element,
    addEventListener: (event, handler)=>{ if(event==='click')clicks.push(handler); }
  };
  const env = vm.createContext({
    document, window:{}, location:{search}, URLSearchParams, localStorage:{getItem:()=>null},
    fetch: url=> { if(Array.isArray(expectedUrl))assert.ok(expectedUrl.includes(url));else assert.equal(url,expectedUrl); fetches++; return load(url); },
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

test('football incident fixture matches its underlying timeline feed replay', () => {
  const {demoFootballTimeline}=require('../scripts/replay-football-timeline.js');
  assert.deepEqual(timeline,demoFootballTimeline());
});
test('same match modal displays VAR then hides stale events, and resets its original caption', async () => {
  const ui=boot('?sportsTimeline=1',async()=>({ok:true,json:async()=>timeline}),'./sports-timeline-demo.json');
  const caption=ui.node('#match-dialog p.muted');
  ui.click(0);await flushed();
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  assert.match(caption.textContent,/not available yet/);
  ui.tick();
  assert.equal(ui.node('#match-score').textContent,'1 : 0');
  assert.match(caption.textContent,/Goal under review.*VAR review in progress/);
  ui.tick();
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  assert.match(caption.textContent,/Goal overturned/);
  ui.tick();
  assert.match(caption.textContent,/Yellow card.*Substitution/);
  ui.tick();
  assert.match(caption.textContent,/Event history hidden/);
  assert.equal(ui.timers.size,0);
  ui.node('#match-dialog').close();ui.click(1);
  assert.equal(caption.textContent,'Illustrative score and status, not a live feed.');
});

test('stats replay keeps missing and zero distinct, and suppresses stale observations',async()=>{
  const data=require('../sports-statistics-demo.json');
  const {demoFootballStats}=require('../scripts/replay-football-stats.js');
  assert.deepEqual(data,demoFootballStats());
  const ui=boot('?sportsStats=1',async()=>({ok:true,json:async()=>data}),'./sports-statistics-demo.json');
  const note=ui.node('#match-dialog p.muted');
  ui.click(0);await flushed();
  assert.match(note.textContent,/not available yet/);
  ui.tick();assert.match(note.textContent,/On target 1 : –/);
  ui.tick();assert.match(note.textContent,/old values hidden/);
  ui.tick();assert.match(note.textContent,/On target 1 : 0/);
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  const half=boot('?sportsStats=1&statsPeriod=firstHalf',async()=>({ok:true,json:async()=>data}),'./sports-statistics-demo.json');
  half.click(0);await flushed();half.tick();
  assert.match(half.node('#match-meta').textContent,/First half/);
  assert.match(half.node('#match-dialog p.muted').textContent,/Shots 2 : 0/);
  assert.doesNotMatch(half.node('#match-dialog p.muted').textContent,/On target/);
});

test('form demo shows each team separately and labels the H2H perspective and pending results',async()=>{
  const data=require('../sports-form-demo.json');
  assert.deepEqual(data,require('../scripts/replay-football-form.js').demoFootballForm());
  const ui=boot('?sportsForm=1',async()=>({ok:true,json:async()=>data}),'./sports-form-demo.json');
  ui.click(0);await flushed();
  assert.equal(ui.node('#match-score').textContent,'–');
  assert.match(ui.node('#match-meta').textContent,/Pre-match demo/);
  const note=ui.node('#match-dialog p.muted');
  assert.match(note.textContent,/Arsenal: 2W 1D 0L \(1 pending\).*Chelsea: 1W 1D 1L \(1 pending\).*H2H \(Arsenal perspective\): 1W 1D 0L \(1 pending\)/);
  assert.equal(ui.timers.size,0);
  ui.node('#match-dialog').close();ui.click(1);
  assert.equal(note.textContent,'Illustrative score and status, not a live feed.');
  assert.equal(ui.fetches(),1);
});

test('form demo rejects misattributed history',async()=>{
  const data=require('../sports-form-demo.json');
  const ui=boot('?sportsForm=1',async()=>({ok:true,json:async()=>({...data,form:{...data.form,home:data.form.away}})}),'./sports-form-demo.json');
  ui.click(0);await flushed();
  assert.match(ui.node('#match-meta').textContent,/Demo form unavailable/);
  assert.equal(ui.node('#match-score').textContent,'–');
});

test('standings demo shows the two exact teams and hides expired positions',async()=>{
  const data=require('../sports-standings-demo.json');
  assert.deepEqual(data,require('../scripts/replay-football-standings.js').demoFootballStandings());
  for(const [query,expected] of [['',/2026\/27.*Arsenal #2 \(5 pts, 3 played\).*Chelsea #3 \(4 pts, 3 played\)/],
    ['&standingsState=expired',/^Standings out of date. Positions and points hidden.$/]]){
    const ui=boot('?sportsStandings=1'+query,async()=>({ok:true,json:async()=>data}),'./sports-standings-demo.json');
    ui.click(0);await flushed();
    assert.match(ui.node('#match-meta').textContent,/Pre-match demo · Standings/);
    assert.match(ui.node('#match-dialog p.muted').textContent,expected);
    assert.equal(ui.node('#match-score').textContent,'–');
    assert.equal(ui.timers.size,0);
    ui.node('#match-dialog').close();ui.click(1);
    assert.equal(ui.node('#match-dialog p.muted').textContent,'Illustrative score and status, not a live feed.');
    assert.equal(ui.fetches(),1);
  }
});

test('standings demo rejects cross-season payloads',async()=>{
  const data=require('../sports-standings-demo.json');
  const ui=boot('?sportsStandings=1',async()=>({ok:true,json:async()=>({...data,scope:{...data.scope,seasonId:'2025-26'}})}),'./sports-standings-demo.json');
  ui.click(0);await flushed();
  assert.match(ui.node('#match-meta').textContent,/standings unavailable/);
  assert.doesNotMatch(ui.node('#match-dialog p.muted').textContent,/#\d/);
});

test('unified match preview switches sections, cancels pending replies and leaves other matches alone',async()=>{
  let release;
  const ui=boot('?sportsMatch=1',async url=>url.includes('timeline')?new Promise(r=>{release=r;}):({ok:true,json:async()=>url.includes('lineup')?require('../sports-lineup-demo.json'):bundle}),
    ['./sports-replay-demo.json','./sports-timeline-demo.json','./sports-lineup-demo.json']);
  const note=ui.node('#match-dialog p.muted');
  ui.click(0);
  const controls=note.beforeNode;
  assert.equal(controls.children.length,7);
  assert.equal(ui.fetches(),0);
  const select=i=>controls.children[i].on.get('click')();
  select(1);await flushed();
  assert.match(ui.node('#match-meta').textContent,/Example home odds/);
  assert.equal(ui.timers.size,1);
  select(3);
  assert.equal(ui.timers.size,0);
  select(2);await flushed();
  assert.match(note.afterNode.children[3].textContent,/Chelsea · Tahmini · 4-4-2/);
  release({ok:true,json:async()=>timeline});await flushed();
  assert.match(note.textContent,/Oyuncu adları örnektir/);
  assert.equal(controls.children[2].attrs['aria-pressed'],'true');
  assert.equal(controls.children[3].attrs['aria-pressed'],'false');
  ui.node('#match-dialog').close();
  assert.equal(controls.removed,true);
  assert.equal(ui.timers.size,0);
  ui.click(1);await flushed();
  assert.match(ui.node('#match-meta').textContent,/Basketball/);
  assert.equal(ui.fetches(),3);
});

test('lineup demo renders both squads but drops projected and withdrawn players promptly',async()=>{
  const lineup=require('../sports-lineup-demo.json');
  assert.deepEqual(lineup,require('../scripts/replay-football-lineup.js').runLineupDemo());
  assert.deepEqual(lineup.frames.map(f=>[f.home.state,f.away.state]),[
    ['confirmed','projected'],['confirmed','pending'],['confirmed','confirmed'],['confirmed','withdrawn']]);
  const ui=boot('?sportsMatch=1',async()=>({ok:true,json:async()=>lineup}),'./sports-lineup-demo.json');
  ui.click(0);
  const note=ui.node('#match-dialog p.muted');
  note.beforeNode.children[2].on.get('click')();
  await flushed();
  const roster=()=>note.afterNode.children;
  assert.equal(roster()[1].children[1].children.length,11);
  assert.equal(roster()[2].children[1].children.length,4);
  assert.match(roster()[3].textContent,/Chelsea · Tahmini/);
  ui.tick();assert.equal(roster().length,4);assert.match(roster()[3].textContent,/Henüz açıklanmadı/);
  ui.tick();assert.equal(roster().length,6);assert.match(roster()[3].textContent,/Kesinleşti/);
  ui.tick();assert.equal(roster().length,4);assert.match(roster()[3].textContent,/Geri çekildi/);
  const block=note.afterNode;
  note.beforeNode.children[0].on.get('click')();
  assert.equal(block.removed,true);
  assert.equal(ui.timers.size,0);
});

test('shared match flow does not reset score on section changes and follows the VAR correction',async()=>{
  const data=require('../sports-unified-demo.json');
  const ui=boot('?sportsMatch=1&flow=unified',async()=>({ok:true,json:async()=>data}),'./sports-unified-demo.json');
  ui.click(0);await flushed();
  const note=ui.node('#match-dialog p.muted');
  const controls=note.beforeNode;
  const [back,status,next]=controls.children;
  assert.equal(status.textContent,'1 / 9');
  assert.equal(back.disabled,true);
  for(let i=0;i<3;i++)next.on.get('click')();
  assert.equal(status.textContent,'4 / 9');
  assert.equal(ui.node('#match-score').textContent,'1 : 0');
  const group=note.beforeNodes[0];
  group.children[3].on.get('click')();
  assert.equal(ui.node('#match-score').textContent,'1 : 0');
  next.on.get('click')();
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  assert.match(note.textContent,/overturned/);
  group.children[1].on.get('click')();
  assert.equal(status.textContent,'5 / 9');
  assert.equal(ui.node('#match-score').textContent,'0 : 0');
  assert.match(note.textContent,/askıda/);
  assert.equal(ui.fetches(),1);
  ui.node('#match-dialog').close();
  assert.equal(controls.removed,true);
});

test('direct links open the requested demo phase and approved section only',async()=>{
  const data=require('../sports-unified-demo.json');
  const prefix='?sportsMatch=1&flow=unified';
  const load=async()=>({ok:true,json:async()=>data});
  for(const [query,metadata,score,tab] of [['&start=pre',/Maç öncesi/,'–',0],
    ['&start=live',/Canlı örnek.*10′/,'0 : 0',3],
    ['&start=pre&tab=lineup',/Maç öncesi/,'–',2],
    ['&start=live&tab=invalid',/Canlı örnek/,'0 : 0',3]]){
    const ui=boot(prefix+query,load,'./sports-unified-demo.json');
    await flushed();
    assert.equal(ui.node('#match-dialog').open,true);
    assert.match(ui.node('#match-meta').textContent,metadata);
    assert.equal(ui.node('#match-score').textContent,score);
    assert.equal(ui.node('#match-dialog p.muted').beforeNodes[0].children[tab].attrs['aria-pressed'],'true');
    ui.node('#match-dialog').close();
    assert.equal(ui.node('#match-dialog').open,false);
  }
  for(const query of ['?start=live',prefix+'&start=unknown',prefix]){
    const ui=boot(query,load,'./sports-unified-demo.json');
    assert.equal(ui.node('#match-dialog').open,false);
    assert.equal(ui.fetches(),0);
  }
});

test('the separate scheduled fixture never loads London match data or uses its score',async()=>{
  const bundle=require('../sports-prematch-demo.json');
  assert.deepEqual(bundle,require('../scripts/replay-football-prematch.js').runPrematchDemo());
  const prefix='?sportsMatch=1&flow=unified&fixture=clasico';
  const url='./sports-prematch-demo.json';
  const ui=boot(prefix+'&start=pre&tab=lineup',async()=>({ok:true,json:async()=>bundle}),url);
  await flushed();
  const note=ui.node('#match-dialog p.muted');
  assert.equal(ui.node('#match-title').textContent,'Barcelona vs Madrid');
  assert.equal(ui.node('#match-score').textContent,'–');
  assert.match(ui.node('#match-meta').textContent,/21:00 TSİ/);
  assert.match(note.afterNode.children[0].textContent,/Barcelona · Tahmini/);
  assert.match(note.afterNode.children[3].textContent,/Madrid · Henüz açıklanmadı/);
  note.beforeNode.children[2].on.get('click')();
  assert.match(note.afterNode.children[3].textContent,/Madrid · Kesinleşti/);
  assert.equal(ui.node('#match-score').textContent,'–');
  note.beforeNodes[0].children[5].on.get('click')();
  await flushed();
  assert.match(note.textContent,/geçmiş verisi yüklenemedi/);
  assert.equal(ui.fetches(),1);
  const wrong=boot(prefix+'&start=pre',async()=>({ok:true,json:async()=>require('../sports-unified-demo.json')}),url);
  await flushed();
  assert.match(wrong.node('#match-dialog p.muted').textContent,/yüklenemedi/);
  assert.equal(wrong.node('#match-score').textContent,'–');
  assert.equal(boot(prefix+'&start=live').node('#match-dialog').open,false);
});

test('scheduled derby uses its own archive in both tabs with one read, and rejects crossed fixture history',async()=>{
  const data=require('../sports-prematch-history-demo.json');
  assert.deepEqual(data,require('../scripts/replay-football-prematch-history.js').demoPrematchHistory());
  assert.equal(data.form.form.headToHead.wins,1);
  assert.deepEqual(data.standings.current.rows.map(r=>r.points),[4,3,2,1]);
  const path='./sports-prematch-history-demo.json';
  const setup=(suffix,archive)=>boot('?sportsMatch=1&flow=unified&fixture=clasico&start=pre&tab=form'+suffix,
    async url=>({ok:true,json:async()=>url===path?archive:require('../sports-prematch-demo.json')}),[path,'./sports-prematch-demo.json']);
  const ui=setup('',data);await flushed();
  const note=ui.node('#match-dialog p.muted');
  assert.match(note.textContent,/Barcelona: 1W 1D 0L.*Madrid: 1W 0D 1L.*H2H/);
  note.beforeNodes[0].children[6].on.get('click')();await flushed();
  assert.match(note.textContent,/Demo Iberian League.*Barcelona #1 \(4 pts, 2 played\).*Madrid #2 \(3 pts, 2 played\)/);
  assert.equal(ui.fetches(),2);
  assert.equal(ui.node('#match-score').textContent,'–');
  const stale=setup('&standingsState=expired',data);await flushed();
  stale.node('#match-dialog p.muted').beforeNodes[0].children[6].on.get('click')();await flushed();
  assert.match(stale.node('#match-dialog p.muted').textContent,/Positions and points hidden/);
  const bad=setup('',{...data,form:require('../sports-form-demo.json')});await flushed();
  assert.match(bad.node('#match-dialog p.muted').textContent,/geçmiş verisi yüklenemedi/);
});
