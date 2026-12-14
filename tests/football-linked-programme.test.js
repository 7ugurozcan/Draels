'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {buildLinkedProgramme}=require('../scripts/replay-linked-programme.js');
const {runPrematchDemo}=require('../scripts/replay-football-prematch.js');
const {runUnifiedFootballDemo}=require('../scripts/replay-football-unified.js');
const bundle=require('../sports-linked-programme-demo.json');
const london=runUnifiedFootballDemo(),scheduled=runPrematchDemo();

test('programme, live and results link the same fixture to its exact detail frame',()=>{
  assert.deepEqual(bundle,buildLinkedProgramme());
  const {before_kickoff,in_play,full_time}=bundle.snapshots;
  const matches=[before_kickoff.programme.programme[0].cards.find(c=>c.key===london.canonicalKey),
    in_play.programme.live[0],full_time.programme.results[0]];
  for(const [i,card] of matches.entries()){
    const checkpoint=[before_kickoff,in_play,full_time][i];
    const link=checkpoint.links[card.key];
    const frame=london.frames.find(f=>f.id===link.frame);
    assert.equal(card.key,london.canonicalKey);
    assert.equal(card.state,frame.phase);
    assert.deepEqual(card.score,i?frame.score:null);
    assert.equal(card.home.name,'Arsenal');
    assert.equal(link.fixture,'london');
  }
  assert.deepEqual(matches[2].result.regulationScore,[1,0]);
  assert.equal(new Set(matches.map(c=>c.startTime)).size,1);
});
test('the independent scheduled fixture is never promoted by the other match clock',()=>{
  for(const {programme,links} of Object.values(bundle.snapshots)){
    const match=programme.programme[0].cards.find(c=>c.key===scheduled.canonicalKey);
    assert.equal(match.state,'scheduled');
    assert.equal(match.score,null);
    assert.equal(match.startTime,scheduled.startsAt);
    assert.equal(match.home.name,'Barcelona');
    assert.deepEqual(links[match.key],{fixture:'clasico',frame:'pre_match'});
  }
});
test('known team names cannot replace canonical identity',()=>{
  assert.throws(()=>buildLinkedProgramme({london:{...london,canonicalKey:'demo:another-fixture'}}),/canonical fixture/);
  assert.throws(()=>buildLinkedProgramme({scheduled:{...scheduled,canonicalKey:london.canonicalKey}}),/canonical fixture/);
  assert.throws(()=>buildLinkedProgramme({scheduled:{...scheduled,matchKey:london.matchKey}}),/match label/);
});
test('existing browser card projection reads all three checkpoints without remapping scores',async()=>{
  const {mapProgramme}=await import('../programme-preview.mjs');
  for(const [snapshot,view] of [['before_kickoff','today'],['in_play','live'],['full_time','results']]){
    const data=mapProgramme(bundle.snapshots[snapshot].programme,view);
    assert.ok(data.visible.has(london.canonicalKey));
    const row=data.matches.find(m=>m[7].key===london.canonicalKey);
    assert.equal(row[3],view==='today'?'–':view==='live'?'0 : 0':'1 : 0');
  }
});
