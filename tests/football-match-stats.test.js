'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {normalizeFootballStats,statisticsRows}=require('../lib/football-match-stats.js');
const {createLiveReplay}=require('../lib/sports-live-replay.js');
const row=periods=>({startsAt:100,periods});

test('individual periods remain distinct; missing, zero and unit values are explicit',()=>{
 const summary=normalizeFootballStats(row({
  match:{home:{shots:8,shotsOnTarget:2,possessionPct:51.4,expectedGoals:0.8},away:{shots:2,shotsOnTarget:0,possessionPct:48.6}},
  firstHalf:{home:{shots:3},away:null}
 }));
 assert.deepEqual(statisticsRows(summary,'match').find(x=>x.key==='shotsOnTarget'),{key:'shotsOnTarget',unit:'count',home:2,away:0});
 assert.deepEqual(statisticsRows(summary,'firstHalf'),[{key:'shots',unit:'count',home:3,away:null}]);
 assert.equal(statisticsRows(summary,'extraTime'),null);
 assert.throws(()=>statisticsRows(summary,'q1'),RangeError);
});
test('derived pass accuracy needs actual positive attempts and completed values',()=>{
 const summary=normalizeFootballStats(row({match:{home:{passes:222,passesCompleted:183},away:{passes:0,passesCompleted:0}},
  firstHalf:{home:{passes:20},away:{passes:40,passesCompleted:0}}}));
 assert.deepEqual(statisticsRows(summary,'match').at(-1),{key:'passAccuracyPct',unit:'percent',home:82.4,away:null});
 assert.deepEqual(statisticsRows(summary,'firstHalf').at(-1),{key:'passAccuracyPct',unit:'percent',home:null,away:0});
});
test('impossible counts, possession totals, unsupported metrics or period labels are rejected',()=>{
 assert.equal(normalizeFootballStats(row({match:{home:{shots:1,shotsOnTarget:2}}})),null);
 assert.equal(normalizeFootballStats(row({match:{home:{passes:4,passesCompleted:5}}})),null);
 assert.equal(normalizeFootballStats(row({match:{home:{possessionPct:48},away:{possessionPct:58}}})),null);
 assert.equal(normalizeFootballStats(row({match:{home:{freeThrows:3}}})),null);
 assert.equal(normalizeFootballStats(row({quarter1:{home:{shots:4}}})),null);
 assert.equal(normalizeFootballStats(row({match:{home:{shots:2.2}}})),null);
});
test('football period data has independent freshness and cannot leak into a rescheduled fixture',()=>{
 const replay=createLiveReplay({ttlMs:{footballStats:10}});
 const base={source:'demo',eventId:'football-stats'};
 const score=(phase,revision,observedAt,startsAt=100)=>replay.ingest({...base,channel:'score',phase,revision,observedAt,startsAt},observedAt);
 const stats=(revision,observedAt,periods,startsAt=100)=>replay.ingest({...base,channel:'footballStats',revision,observedAt,startsAt,periods},observedAt);
 const view=at=>replay.snapshot('demo:football-stats',at).streams.footballStats;
 score('scheduled',1,90);stats(1,91,{match:{home:{shots:0}}});
 assert.equal(view(91).state,'unavailable');
 score('live',2,100);
 assert.equal(view(101).state,'stale');
 assert.equal(view(101).data,null);
 stats(2,102,{firstHalf:{home:{shots:2}}});
 assert.equal(view(102).state,'fresh');
 assert.equal(statisticsRows(view(102).data,'firstHalf')[0].home,2);
 score('finished',3,200);
 assert.equal(view(200).state,'stale');
 assert.equal(statisticsRows(view(200).data,'firstHalf')[0].home,2);
 score('live',4,201,201);
 assert.equal(view(201).state,'awaiting_context');
 assert.equal(view(201).data,null);
});

test('stats demo distinguishes pre-match, current data, outage and recovery without defaults',()=>{
 const {demoFootballStats}=require('../scripts/replay-football-stats.js');
 const demo=demoFootballStats();
 assert.equal(demo.mode,'synthetic_offline');
 assert.deepEqual(demo.frames.map(x=>x.state),['unavailable','fresh','stale','fresh']);
 assert.equal(demo.frames[1].match.find(x=>x.key==='shotsOnTarget').away,null);
 assert.equal(demo.frames[2].match,null);
 assert.equal(demo.frames[3].match.find(x=>x.key==='shotsOnTarget').away,0);
});

test('the synthetic adapter passes football stats to the read model on their own lane',async()=>{
 const {createReplayIngest}=require('../lib/sports-replay-ingest.js');
 const replay=createLiveReplay(), ev={source:'demo',eventId:'adapter-stat',startsAt:100,revision:1,observedAt:100};
 const adapter=createReplayIngest({replay,clock:()=>110,readBatch:()=>({status:'ok',rows:[
  {...ev,channel:'score',phase:'live'},
  {...ev,channel:'footballStats',periods:{match:{home:{corners:0},away:{corners:2}}}}
 ]})});
 const result=await adapter.check();
 assert.equal(result.accepted,2);
 const got=replay.snapshot('demo:adapter-stat',110).streams;
 assert.equal(got.stats.state,'missing');
 assert.deepEqual(statisticsRows(got.footballStats.data),[{key:'corners',unit:'count',home:0,away:2}]);
});
