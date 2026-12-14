'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const key='demo:fixture';
const event={source:'demo',eventId:'fixture'};
function setup(){
 const replay=createLiveReplay({ttlMs:{odds:15,score:1000}});
 const score=(revision,observedAt,receivedAt)=>replay.ingest({...event,channel:'score',
  revision,observedAt,phase:'live',startsAt:50,homeScore:0,awayScore:0},receivedAt);
 const odds=(revision,observedAt,receivedAt,decimal=2)=>replay.ingest({...event,channel:'odds',
  revision,observedAt,phase:'live',status:'open',prices:[{id:'home',decimal}]},receivedAt);
 return {replay,score,odds,d:at=>replay.diagnostics(key,at)};
}
test('source observation age, observation-to-receipt delay and cadence remain distinct',()=>{
 const {score,odds,d}=setup();
 score(1,100,105);
 odds(1,104,106);
 odds(2,112,117);
 const sample=d(118).odds;
 assert.equal(sample.observationAgeMs,6);
 assert.equal(sample.observationToReceiptMs,5);
 assert.equal(sample.acceptedObservationGapMs,8);
 assert.equal(sample.acceptedReceiptGapMs,11);
 assert.equal(sample.observations,2);
 assert.equal(sample.changes,0);
 assert.equal(sample.state,'fresh');
 assert.equal(d(118).stats.lastAcceptedObservedAt,null);
 assert.equal(d(118).stats.state,'missing');
});
test('repeated, invalid and old odds are counted but cannot make a stale market fresh',()=>{
 const {score,odds,d}=setup();
 score(1,100,100);
 odds(3,101,102);
 assert.equal(odds(3,111,112),'duplicate');
 assert.equal(odds(2,117,118),'stale_revision');
 assert.equal(odds(4,119,120,0),'invalid');
 assert.equal(d(120).odds.lastAttemptReceivedAt,120);
 assert.equal(d(120).odds.state,'stale');
 assert.equal(d(120).odds.lastAcceptedObservedAt,101);
 assert.deepEqual(d(120).odds.decisions,{added:1,duplicate:1,stale_revision:1,invalid_payload:1});
 odds(4,121,122,1.9);
 assert.equal(d(122).odds.state,'fresh');
 assert.equal(d(122).odds.lastPayloadChangeObservedAt,121);
 assert.equal(d(122).odds.changes,1);
});
test('diagnostics snapshots cannot mutate counters or move the replay clock',()=>{
 const {score,odds,d,replay}=setup();
 score(1,100,100); odds(1,101,102);
 const far=d(1000);far.odds.decisions.added=100;
 assert.equal(replay.diagnostics('demo:other',1000),null);
 assert.equal(odds(2,103,104,1.91),'updated');
 assert.equal(d(104).odds.decisions.added,1);
 assert.equal(d(104).odds.decisions.updated,1);
 assert.throws(()=>d(103),RangeError);
});

test('offline trace preserves the distinction between a duplicate and recovery',()=>{
 const {demoFeedHealth}=require('../scripts/replay-feed-health.js');
 const trace=demoFeedHealth();
 assert.equal(trace.mode,'synthetic_offline');
 assert.deepEqual([trace.fresh.state,trace.stale.state,trace.recovered.state],['fresh','stale','fresh']);
 assert.equal(trace.stale.decisions.duplicate,1);
 assert.equal(trace.recovered.changes,1);
});
