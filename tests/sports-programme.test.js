'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createFixtureIndex } = require('../lib/sports-fixture-index.js');
const { createLiveReplay } = require('../lib/sports-live-replay.js');
const { createProgramme } = require('../lib/sports-programme.js');

const epoch = Date.parse;
function build() {
  const index = createFixtureIndex();
  const put = (eventId, revision, phase, start, source = 'demo') =>
    index.ingest({ source, eventId, revision, phase, startsAt: epoch(start) });
  return { put, view: (now, options) => createProgramme(index).view({ now: epoch(now), ...options }) };
}
const ids = xs => xs.map(x => x.eventId);

test('splits today and tomorrow at Istanbul midnight, independent of host timezone', () => {
  const { put, view } = build();
  put('today', 1, 'scheduled', '2026-12-14T20:59:59.999Z');
  put('tomorrow', 1, 'scheduled', '2026-12-14T21:00:00Z');
  const r = view('2026-12-14T19:30:00Z', {days:2});
  assert.equal(r.timezone,'Europe/Istanbul');
  assert.equal(r.today,'2026-12-14');
  assert.deepEqual(r.programme.map(x=>[x.date,ids(x.fixtures)]), [
    ['2026-12-14',['today']],['2026-12-15',['tomorrow']]
  ]);
});
test('discovers additional days and leaves unsupported or absent dates empty', () => {
  const { put, view } = build();
  const now='2026-12-13T22:00:00Z';
  put('last', 1, 'scheduled', '2027-01-13T20:59:59.999Z');
  put('outside', 1, 'scheduled', '2027-01-13T21:00:00Z');
  const r=view(now);
  assert.equal(r.programme.length,31);
  assert.equal(r.programme[0].date,'2026-12-14');
  assert.equal(r.programme[30].date,'2027-01-13');
  assert.deepEqual(ids(r.programme[30].fixtures),['last']);
  assert.equal(r.programme.flatMap(x=>x.fixtures).length,1);
  assert.throws(()=>view(now,{days:32}));
});
test('uses the same match across programme, live, and result even over midnight', () => {
  const replay = createLiveReplay();
  const programme = createProgramme(replay);
  const startAt=epoch('2026-12-14T20:00:00Z');
  const put=(revision, observedAt, phase, homeScore=null, awayScore=null)=>replay.ingest({
    source:'demo',eventId:'same',channel:'score',revision,observedAt,phase,startsAt:startAt,homeScore,awayScore
  },observedAt);
  put(1,startAt-1000,'scheduled');
  assert.equal(programme.view({now:startAt-1000}).programme[0].fixtures[0].key,'demo:same');
  put(2,startAt,'live',0,0);
  const end=epoch('2026-12-14T22:00:00Z');
  assert.equal(programme.view({now:end}).live[0].key,'demo:same');
  put(3,end,'finished',1,0);
  assert.equal(programme.view({now:end}).results[0].key,'demo:same');
  assert.equal(programme.view({now:end}).live.length,0);
});
test('reports overdue schedules and postponements instead of inventing live status', () => {
  const { put, view } = build();
  const start='2026-12-14T10:00:00Z';
  put('overdue',1,'scheduled',start);
  put('rescheduled',1,'scheduled',start);
  put('rescheduled',2,'postponed',start);
  assert.equal(put('rescheduled',1,'scheduled',start),'stale');
  const r=view('2026-12-14T10:01:00Z');
  assert.deepEqual(ids(r.awaitingUpdate),['overdue']);
  assert.deepEqual(ids(r.notices),['rescheduled']);
  assert.deepEqual(ids(r.live),[]);
  put('rescheduled',3,'scheduled','2026-12-15T12:00:00Z');
  const resumed=view('2026-12-14T10:02:00Z');
  assert.deepEqual(ids(resumed.notices),[]);
  assert.deepEqual(ids(resumed.programme[1].fixtures),['rescheduled']);
});
test('keeps overlapping provider IDs separate and surfaces result corrections', () => {
  const index=createFixtureIndex();
  const now=epoch('2026-12-14T10:00:00Z');
  const row={eventId:'12',phase:'finished',startsAt:now-60,homeScore:3,awayScore:0};
  index.ingest({...row,source:'one',revision:1});
  index.ingest({...row,source:'two',revision:1});
  index.ingest({...row,source:'one',revision:2,homeScore:2});
  const results=createProgramme(index).view({now}).results;
  assert.deepEqual(new Map(results.map(m=>[m.key,m.homeScore])),new Map([['one:12',2],['two:12',3]]));
});
