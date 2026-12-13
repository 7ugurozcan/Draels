'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { createFixtureIndex, eventKey } = require('../lib/sports-fixture-index');

const start = Date.parse('2027-01-13T18:00:00Z');
const row = fields => ({source:'replay', eventId:'match-1', revision:1, phase:'scheduled', startsAt:start, ...fields});

test('discovers a future match and retains one identity from programme to result', () => {
  const index = createFixtureIndex();
  assert.equal(index.ingest(row()), 'added');
  assert.equal(index.list({from:start, until:start+86400000, phase:'scheduled'}).length, 1);
  assert.equal(index.ingest(row({revision:2,phase:'live',homeScore:0,awayScore:0})), 'updated');
  assert.equal(index.list({phase:'scheduled'}).length, 0);
  assert.equal(index.list({phase:'live'})[0].homeScore, 0);
  assert.equal(index.ingest(row({revision:3,phase:'finished',homeScore:1,awayScore:0})), 'updated');
  assert.equal(index.list().length, 1);
  assert.equal(index.get('replay:match-1'), index.list({phase:'finished'})[0]);
});

test('ignores replay and older revisions, and identifies same-revision conflicts', () => {
  const index = createFixtureIndex();
  const live = row({revision:2,phase:'live',homeScore:0,awayScore:0});
  assert.equal(index.ingest(live),'added');
  assert.equal(index.ingest(live),'duplicate');
  assert.equal(index.ingest(row()),'stale');
  assert.equal(index.ingest({...live,homeScore:2}),'conflict');
  assert.equal(index.get('replay:match-1').homeScore,0);
});

test('accepts newer postponement and result corrections without creating a new match', () => {
  const index = createFixtureIndex();
  index.ingest(row());
  index.ingest(row({revision:2,phase:'postponed',startsAt:start}));
  assert.equal(index.list({phase:'postponed'})[0].homeScore,null);
  index.ingest(row({revision:3,startsAt:start+86400000}));
  assert.equal(index.list({until:start+86400000}).length,0);
  index.ingest(row({revision:4,startsAt:start+86400000,phase:'finished',homeScore:2,awayScore:0}));
  index.ingest(row({revision:5,startsAt:start+86400000,phase:'finished',homeScore:1,awayScore:0}));
  assert.equal(index.get('replay:match-1').homeScore,1);
  assert.equal(index.list().length,1);
});

test('keeps different source identities distinct and treats invalid input conservatively', () => {
  const index = createFixtureIndex();
  assert.equal(eventKey('other:x','match-1'),null);
  assert.equal(index.ingest(null),'invalid');
  assert.equal(index.ingest(row({phase:'unknown'})),'invalid');
  assert.equal(index.ingest(row({revision:-1})),'invalid');
  assert.equal(index.ingest(row({startsAt:NaN})),'invalid');
  assert.equal(index.ingest(row({homeScore:-1})),'invalid');
  assert.equal(index.ingest(row({homeScore:undefined})),'invalid');
  index.ingest(row());
  index.ingest(row({source:'alternative'}));
  assert.deepEqual(index.list().map(x=>x.key),['alternative:match-1','replay:match-1']);
  assert.deepEqual(index.list({from:start+1,until:start}),[]);
  assert.equal(Object.isFrozen(index.get('replay:match-1')),true);
});
