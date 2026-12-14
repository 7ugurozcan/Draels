'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createFixtureIndex}=require('../lib/sports-fixture-index.js');
const {createFixtureDirectory}=require('../lib/sports-fixture-directory.js');
const {createFootballResultLedger}=require('../lib/football-result-summary.js');
const {createFootballForm}=require('../lib/football-match-form.js');

function setup(){
 const index=createFixtureIndex(),directory=createFixtureDirectory(),results=createFootballResultLedger();
 const put=(eventId,start,h,a,r=null,props={})=>{
  const {source='demo',sport='football',phase='finished',competition='league',observedAt=start+5,name=h}=props;
  const base={source,eventId,revision:1};
  index.ingest({...base,phase,startsAt:start});
  directory.ingest({...base,sport,competition:{id:competition,name:competition},home:{id:h,name},away:{id:a,name:a}});
  if(r)results.ingest({...base,observedAt,phase,status:'official',regulation:r});
 };
 put('target',100,'a','b',null,{phase:'scheduled'});
 return {put,results,view:options=>createFootballForm({index,directory,results}).view('demo:target',{now:100,...options})};
}

test('home and away form use team perspective; H2H keeps the current home team perspective',()=>{
 const {put,view}=setup();
 put('ab',25,'b','a',[1,2]);put('ac',50,'a','c',[0,0]);put('bd',75,'b','d',[2,1]);
 const x=view();
 assert.deepEqual(x.home.rows.map(y=>[y.key,y.outcome]),[['demo:ac','draw'],['demo:ab','win']]);
 assert.deepEqual(x.away.rows.map(y=>[y.key,y.outcome]),[['demo:bd','win'],['demo:ab','loss']]);
 assert.deepEqual(x.headToHead.rows[0].score,[2,1]);
 assert.equal(x.headToHead.rows[0].venue,'away');
 assert.equal(x.headToHead.wins,1);
});
test('does not use future, cancelled, unconfirmed, late-known, or other-provider results',()=>{
 const {put,view}=setup();
 put('p1',10,'a','b',null);
 put('p2',20,'a','b',[2,1],{observedAt:115});
 put('p3',30,'a','b',null,{phase:'cancelled'});
 put('p4',40,'a','b',[2,1],{source:'other'});
 put('p5',105,'a','b',[3,2]);
 put('p6',45,'other-team','b',[2,0],{name:'a'});
 const x=view({now:999});
 assert.equal(x.cutoff,100);
 assert.equal(x.home.rows.length,0);
 assert.equal(x.headToHead.rows.length,0);
 assert.equal(x.headToHead.unconfirmed,2);
 assert.equal(x.away.rows.length,1);
});
test('limit and same-competition filter apply; withdrawn result disappears',()=>{
 const {put,results,view}=setup();
 put('old',10,'a','b',[3,0]);
 put('new',30,'a','b',[0,1]);
 put('cup',40,'b','a',[1,1],{competition:'cup'});
 assert.deepEqual(view({sameCompetition:true,limit:1}).headToHead.rows.map(r=>r.key),['demo:new']);
 results.ingest({source:'demo',eventId:'new',revision:2,observedAt:50,phase:'finished',status:'withdrawn'});
 assert.deepEqual(view({sameCompetition:true,limit:1}).headToHead.rows.map(r=>r.key),['demo:old']);
 assert.equal(view().headToHead.rows[0].key,'demo:cup');
 assert.throws(()=>view({limit:0}),RangeError);
});

test('synthetic H2H fixture keeps the provisional result out of both records',()=>{
 const {demoFootballForm}=require('../scripts/replay-football-form.js');
 const {mode,form}=demoFootballForm();
 assert.equal(mode,'synthetic_offline');
 assert.equal(form.headToHead.rows.length,2);
 assert.equal(form.headToHead.unconfirmed,1);
 assert.deepEqual(form.headToHead.rows.map(r=>r.outcome),['draw','win']);
});
