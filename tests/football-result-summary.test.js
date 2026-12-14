'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createFootballResultLedger}=require('../lib/football-result-summary.js');

const key='demo:cup-1';
function record(input={}){return {source:'demo',eventId:'cup-1',revision:1,observedAt:100,
  phase:'finished',status:'official',regulation:[1,1],...input};}

test('regulation classifications exclude extra time and the shootout',()=>{
 const ledger=createFootballResultLedger();
 ledger.ingest(record({halfTime:[1,1],extraTimeTotal:[2,2],shootout:[4,3]}));
 assert.deepEqual(ledger.summary(key),{state:'official',revision:1,regulationScore:[1,1],outcome:'draw',
  totalGoals:2,overTwoAndHalf:false,bothTeamsScored:true});
});
test('known zero is a score, not missing; partial or live scores are never official',()=>{
 const ledger=createFootballResultLedger();
 assert.equal(ledger.summary(key).state,'missing');
 assert.equal(ledger.ingest(record({phase:'live',status:'provisional',regulation:null,halfTime:[0,0]})),'added');
 assert.equal(ledger.summary(key).state,'pending');
 assert.equal(ledger.ingest(record({revision:2,observedAt:101,regulation:null,extraTimeTotal:[2,1]})),'updated');
 assert.equal(ledger.summary(key).state,'missing_regulation');
 assert.equal(ledger.ingest(record({revision:3,observedAt:102,regulation:[0,0],extraTimeTotal:[2,1]})),'updated');
 assert.equal(ledger.summary(key).totalGoals,0);
});
test('provisional or interrupted events never report a result category',()=>{
 for(const phase of ['finished','postponed','cancelled','abandoned']){
  const ledger=createFootballResultLedger();
  ledger.ingest(record({phase,status:'provisional',regulation:phase==='finished'?[2,1]:null}));
  assert.equal(ledger.summary(key).state,phase==='finished'?'pending':'unavailable');
  assert.equal(ledger.summary(key).outcome,null);
 }
});
test('equal-revision conflict clears the result until a newer revision confirms it',()=>{
 const ledger=createFootballResultLedger();
 assert.equal(ledger.ingest(record()),'added');
 assert.equal(ledger.ingest(record({observedAt:101})),'duplicate');
 assert.equal(ledger.ingest(record({observedAt:102,regulation:[2,1]})),'conflict');
 assert.equal(ledger.summary(key).state,'conflict');
 assert.equal(ledger.summary(key).overTwoAndHalf,null);
 assert.equal(ledger.ingest(record({revision:2,observedAt:103,regulation:[2,1]})),'explicit_correction_required');
 assert.equal(ledger.ingest(record({revision:2,observedAt:104,status:'corrected',regulation:[2,1]})),'updated');
 assert.equal(ledger.summary(key).state,'corrected');
 assert.equal(ledger.summary(key).outcome,'home');
});
test('out-of-order observations, impossible segment scores and withdrawals are distinct',()=>{
 const ledger=createFootballResultLedger();
 assert.equal(ledger.ingest(record({halfTime:[2,0]})),'invalid');
 assert.equal(ledger.ingest(record({extraTimeTotal:[0,1]})),'invalid');
 assert.equal(ledger.ingest(record()),'added');
 assert.equal(ledger.ingest(record({revision:2,observedAt:99,status:'corrected'})),'regressed_time');
 assert.equal(ledger.ingest(record({revision:2,observedAt:105,status:'withdrawn',regulation:null})),'updated');
 assert.equal(ledger.ingest(record({observedAt:110})),'stale');
 assert.equal(ledger.summary(key).state,'withdrawn');
 assert.equal(ledger.summary(key).totalGoals,null);
});

test('synthetic result lifecycle is pending, official, corrected and withdrawn',()=>{
 const {demoFootballResults}=require('../scripts/replay-football-results.js');
 const {mode,frames}=demoFootballResults();
 assert.equal(mode,'synthetic_offline');
 assert.deepEqual(frames.map(x=>x.state),['pending','official','corrected','withdrawn']);
 assert.deepEqual(frames.map(x=>x.overTwoAndHalf),[null,false,true,null]);
});
