'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createFixtureIndex}=require('../lib/sports-fixture-index.js');
const {createFixtureDirectory}=require('../lib/sports-fixture-directory.js');
const {createProgrammeCards}=require('../lib/sports-programme-cards.js');

const now = Date.parse('2026-12-14T12:00:00+03:00');
function entry(eventId, options = {}) {
  return {source:'demo',eventId,revision:1,sport:'football',competition:{id:'l1',name:'Example league'},
    home:{id:'h',name:'Home club'},away:{id:'a',name:'Away club'},...options};
}

test('directory accepts corrections but holds ambiguous identity changes and old revisions',()=>{
  const directory=createFixtureDirectory();
  assert.equal(directory.ingest(entry('9')),'added');
  assert.equal(directory.ingest(entry('9')),'duplicate');
  assert.equal(directory.ingest(entry('9',{home:{id:'h',name:'Home team'}})),'conflict');
  assert.equal(directory.ingest(entry('9',{revision:2,home:{id:'h',name:'Home team'}})),'updated');
  assert.equal(directory.ingest(entry('9')),'stale');
  assert.equal(directory.ingest(entry('9',{revision:3,home:{id:'other',name:'Similar club'}})),'identity_conflict');
  assert.equal(directory.get('demo:9').home.name,'Home team');
});
test('only supported sports and distinct participants qualify; sport namespaces matter',()=>{
  const directory=createFixtureDirectory();
  assert.equal(directory.ingest(entry('9',{sport:'e-football'})),'invalid');
  assert.equal(directory.ingest(entry('9',{away:{id:'h',name:'Away'}})),'invalid');
  assert.equal(directory.ingest(entry('9',{home:{id:'h',name:'Bad\nName'}})),'invalid');
  assert.equal(directory.ingest(entry('9')),'added');
  assert.equal(directory.ingest(entry('10',{sport:'basketball'})),'added');
  assert.notEqual(directory.get('demo:9').competition.key,directory.get('demo:10').competition.key);
  assert.equal(directory.get('other:9'),null);
});
test('joins fixture and catalogue by exact key, preserving unknown matches without inventing cards',()=>{
  const index=createFixtureIndex(),dir=createFixtureDirectory();
  for(const eventId of ['1','2','3'])index.ingest({source:'demo',eventId,revision:1,phase:'scheduled',startsAt:now+1});
  dir.ingest(entry('1'));
  dir.ingest(entry('2',{sport:'basketball'}));
  dir.ingest(entry('3',{source:'other'}));
  const cards=createProgrammeCards(index,dir);
  const all=cards.view({now});
  assert.deepEqual(all.programme[0].cards.map(c=>c.key),['demo:1','demo:2']);
  assert.deepEqual(all.withoutMetadata,['demo:3']);
  assert.deepEqual(all.facets.sports,[{key:'football',count:1},{key:'basketball',count:1}]);
  assert.deepEqual(cards.view({now,sport:'basketball'}).programme[0].cards.map(c=>c.key),['demo:2']);
  assert.deepEqual(cards.view({now,competition:'football:demo:l1'}).programme[0].cards.map(c=>c.key),['demo:1']);
  dir.ingest(entry('3'));
  assert.deepEqual(cards.view({now}).withoutMetadata,[]);
});
test('card identity survives kickoff and full time, unknown scores are not converted to zero',()=>{
  const index=createFixtureIndex(),dir=createFixtureDirectory();
  dir.ingest(entry('1'));
  const cards=createProgrammeCards(index,dir);
  const base={source:'demo',eventId:'1',startsAt:now+1};
  index.ingest({...base,revision:1,phase:'scheduled'});
  const first=cards.view({now}).programme[0].cards[0];
  assert.equal(first.score,null);
  index.ingest({...base,revision:2,phase:'live'});
  const live=cards.view({now:now+2}).live[0];
  assert.equal(live.key,first.key);
  assert.equal(live.score,null);
  index.ingest({...base,revision:3,phase:'finished',homeScore:0,awayScore:1});
  const final=cards.view({now:now+3}).results[0];
  assert.equal(final.key,first.key);
  assert.deepEqual(final.score,[0,1]);
});

test('offline programme fixture has a representative card for each visible state',()=>{
  const {demoProgramme}=require('../scripts/replay-programme.js');
  const demo=demoProgramme();
  assert.equal(demo.mode,'synthetic_offline');
  assert.deepEqual(demo.programme.map(day=>day.cards.length),[1,1,0,1]);
  assert.equal(demo.live[0].sport,'basketball');
  assert.deepEqual(demo.results[0].score,[2,1]);
  assert.equal(demo.notices[0].state,'postponed');
  assert.deepEqual(demo.withoutMetadata,[]);
});
