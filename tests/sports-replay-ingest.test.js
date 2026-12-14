'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createReplayIngest}=require('../lib/sports-replay-ingest.js');
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const key='demo:fx';
const score=(revision=1,observedAt=100)=>({source:'demo',eventId:'fx',channel:'score',revision,observedAt,
 phase:'live',startsAt:90,homeScore:0,awayScore:0});
const odds=(revision=1,observedAt=100)=>({source:'demo',eventId:'fx',channel:'odds',revision,observedAt,
 phase:'live',status:'open',prices:[{id:'home',decimal:2}]});
function harness(responses){
 let stamp=100,calls=0;
 const replay=createLiveReplay({ttlMs:{odds:15}});
 const adapter=createReplayIngest({clock:()=>stamp,replay,baseBackoffMs:10,maxBackoffMs:80,readBatch:async()=>{
  const response=responses[calls++];if(response instanceof Error)throw response;return response;
 }});
 return {adapter,replay,set:t=>{stamp=t;},calls:()=>calls};
}

test('runtime refuses non-synthetic sources before executing the reader',()=>{
 let called=false;
 const readBatch=()=>{called=true;};
 assert.throws(()=>createReplayIngest({source:'third-party',readBatch}),/not authorized/);
 assert.throws(()=>createReplayIngest({mode:'production',readBatch}),/not authorized/);
 assert.equal(called,false);
});
test('concurrent checks share one reader and normalize receipt exactly once',async()=>{
 const {adapter,replay,calls}=harness([{status:'ok',rows:[score(),odds()]}]);
 const a=adapter.check(), b=adapter.check();
 assert.equal(a,b);
 assert.deepEqual(await a,{state:'accepted',retryAt:null,received:2,accepted:2,decisions:{added:2}});
 assert.equal(calls(),1);
 assert.equal(replay.snapshot(key,100).streams.odds.state,'fresh');
});
test('rate limit, repeat, and empty batch cannot refresh old prices; later accepted data can',async()=>{
 const {adapter,replay,set,calls}=harness([
  {status:'ok',rows:[score(),odds()]},
  {status:'rate_limited',retryAfterMs:30},
  {status:'ok',rows:[]},
  {status:'ok',rows:[odds(1,145)]},
  {status:'ok',rows:[odds(2,150)]}
 ]);
 await adapter.check();set(110);
 assert.equal((await adapter.check()).retryAt,140);
 set(130);
 assert.equal((await adapter.check()).state,'deferred');
 assert.equal(calls(),2);
 assert.equal(replay.snapshot(key,130).streams.odds.state,'stale');
 set(140);assert.equal((await adapter.check()).state,'empty');
 assert.equal(replay.snapshot(key,140).streams.odds.state,'stale');
 set(145);assert.equal((await adapter.check()).decisions.duplicate,1);
 assert.equal(replay.snapshot(key,145).streams.odds.state,'stale');
 set(150);assert.equal((await adapter.check()).accepted,1);
 assert.equal(replay.snapshot(key,150).streams.odds.state,'fresh');
 assert.equal(adapter.status().consecutiveFailures,0);
});
test('rejects contaminated or malformed whole batches and reports selected payload failures separately',async()=>{
 const {adapter,replay,set}=harness([
  {status:'ok',rows:[score(),{...odds(),source:'other'}]},
  {status:'ok',rows:[score(),{...odds(),prices:[{id:'home',decimal:0}]}]}
 ]);
 assert.equal((await adapter.check()).state,'invalid_envelope');
 assert.equal(replay.snapshot(key,100),null);
 set(110);
 const result=await adapter.check();
 assert.deepEqual(result.decisions,{added:1,invalid:1});
 assert.equal(replay.snapshot(key,110).streams.odds.state,'missing');
});
test('failed reads back off without exposing error contents; receipt is monotonic within the process',async()=>{
 const {adapter,replay,set}=harness([new Error('example private diagnostic'), {status:'unavailable'},
  {status:'ok',rows:[score(1,125)]},{status:'ok',rows:[odds(1,124)]}]);
 const failed=await adapter.check();
 assert.equal(failed.retryAt,110);
 assert.doesNotMatch(JSON.stringify(adapter.status()),/private/);
 set(110);assert.equal((await adapter.check()).retryAt,130);
 set(130);await adapter.check();
 set(129);await adapter.check();
 assert.equal(replay.snapshot(key,130).streams.odds.receivedAt,130);
});

test('a hung reader is aborted, and late data cannot overwrite a resumed feed',async()=>{
 const replay=createLiveReplay();
 let stamp=100,calls=0,settle,signal;
 const adapter=createReplayIngest({clock:()=>stamp,replay,baseBackoffMs:10,timeoutMs:3,readBatch:request=>{
  if(++calls===1){signal=request.signal;return new Promise(resolve=>{settle=resolve;});}
  return {status:'ok',rows:[score(2,110)]};
 }});
 assert.equal((await adapter.check()).state,'transport_timeout');
 assert.equal(signal.aborted,true);
 assert.equal(replay.snapshot(key,100),null);
 stamp=110;
 assert.equal((await adapter.check()).accepted,1);
 settle({status:'ok',rows:[score(20,110)]});
 await Promise.resolve();await Promise.resolve();
 assert.equal(replay.snapshot(key,110).fixture.revision,2);
});
