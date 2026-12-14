'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createFootballStandings}=require('../lib/football-standings.js');
const scope={source:'demo',competitionId:'league',seasonId:'2026',stageId:'regular'};
const opts={now:1010,maxAgeMs:50};
const row=(teamId,rank,points)=>({teamId,name:teamId,rank,played:2,wins:1,draws:0,losses:1,goalsFor:3,goalsAgainst:2,points});
const frame={...scope,revision:1,observedAt:1000,coverage:'complete',rows:[row('B',2,-1),row('A',1,3)]};
test('keeps supplied ranking and deductions without re-sorting by inferred points',()=>{
  const s=createFootballStandings();
  assert.equal(s.ingest(frame),'added');
  assert.deepEqual(s.view(scope,opts).rows.map(r=>[r.rank,r.teamKey,r.points]),[[1,'demo:A',3],[2,'demo:B',-1]]);
  assert.equal(s.ingest({...frame,rows:[...frame.rows].reverse()}),'duplicate');
});
test('requires the exact provider, competition, season and stage',()=>{
  const s=createFootballStandings();s.ingest(frame);
  for(const other of [{source:'other'},{competitionId:'cup'},{seasonId:'2025'},{stageId:'playoff'}])
    assert.equal(s.view({...scope,...other},opts).state,'missing');
});
test('rejects impossible totals, repeated positions, repeated teams and incomplete complete tables',()=>{
  const s=createFootballStandings();
  for(const rows of [[row('A',2,3)],[row('A',1,3),row('B',1,3)],[row('A',1,3),row('A',2,3)],[{...row('A',1,3),played:1}]])
    assert.equal(s.ingest({...frame,rows}),'invalid');
  assert.equal(s.ingest({...frame,rows:[row('B',2,0)],coverage:'partial'}),'added');
  assert.equal(s.view(scope,opts).state,'partial');
  assert.equal(s.view(scope,opts).rows[0].rank,2);
});
test('a same-revision disagreement hides the table until a valid higher revision arrives',()=>{
  const s=createFootballStandings();s.ingest(frame);
  assert.equal(s.ingest({...frame,rows:[row('A',1,1),row('B',2,0)]}),'conflict');
  assert.deepEqual(s.view(scope,opts).rows,[]);
  assert.equal(s.ingest(frame),'duplicate');
  assert.equal(s.view(scope,opts).state,'conflict');
  assert.equal(s.ingest({...frame,revision:2,observedAt:990}),'stale');
  assert.equal(s.ingest({...frame,revision:2,observedAt:1005}),'updated');
  assert.equal(s.view(scope,opts).state,'complete');
});
test('withholds future, expired and withdrawn tables without falling back',()=>{
  const s=createFootballStandings();s.ingest(frame);
  assert.equal(s.view(scope,{...opts,now:999}).state,'missing');
  assert.equal(s.view(scope,{...opts,now:1051}).state,'stale');
  assert.equal(s.ingest({...frame,revision:2,coverage:'withdrawn',rows:[],observedAt:1001}),'updated');
  assert.equal(s.view(scope,opts).state,'withdrawn');
  assert.deepEqual(s.view(scope,opts).rows,[]);
  assert.equal(s.ingest(frame),'stale');
});
