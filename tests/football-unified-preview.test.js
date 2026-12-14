'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runUnifiedFootballDemo}=require('../scripts/replay-football-unified.js');
const bundle=require('../sports-unified-demo.json');
const frames=Object.fromEntries(bundle.frames.map(f=>[f.id,f]));
test('every section shares one fixture, one revision stream per channel and a monotonic clock',()=>{
  assert.deepEqual(bundle,runUnifiedFootballDemo());
  assert.equal(bundle.canonicalKey,'demo:unified-football');
  assert.equal(new Set(bundle.frames.map(f=>f.id)).size,bundle.frames.length);
  assert.ok(bundle.frames.every((f,i)=>i===0||f.at>bundle.frames[i-1].at));
  const minutes=bundle.frames.map(f=>f.minute).filter(n=>n!==null);
  assert.deepEqual(minutes,[...minutes].sort((a,b)=>a-b));
});
test('kickoff never inherits projected lineups or pre-match prices',()=>{
  assert.equal(frames.pre_match.lineup.away.state,'projected');
  assert.deepEqual(frames.pre_match.score,[null,null]);
  assert.deepEqual(frames.kickoff.score,[0,0]);
  assert.equal(frames.kickoff.lineup.away.roster,null);
  assert.equal(frames.kickoff.odds.homeWin,null);
  assert.equal(frames.live.lineup.away.state,'confirmed');
  assert.equal(frames.live.lineup.away.roster.starters.length,11);
});
test('VAR reverses the score and event together while an interrupted feed hides expired values',()=>{
  assert.deepEqual(frames.goal_under_review.score,[1,0]);
  assert.deepEqual(frames.var_overturn.score,[0,0]);
  assert.equal(frames.var_overturn.timeline.events[0].decision,'overturned');
  assert.equal(frames.var_overturn.odds.homeWin,null);
  assert.notEqual(frames.market_reopened.odds.homeWin,null);
  assert.equal(frames.feed_interrupted.scoreState,'stale');
  assert.equal(frames.feed_interrupted.odds.homeWin,null);
  assert.equal(frames.feed_interrupted.timeline.events,null);
  assert.equal(frames.feed_interrupted.stats.match,null);
  assert.equal(frames.feed_recovered.scoreState,'fresh');
});
test('final frame retains confirmed result and separates reversed goal from the winner',()=>{
  assert.equal(frames.final.phase,'finished');
  assert.deepEqual(frames.final.score,[1,0]);
  assert.equal(frames.final.odds.state,'closed');
  assert.equal(frames.final.timeline.events.filter(e=>e.kind==='goal'&&e.decision==='confirmed').length,1);
});
