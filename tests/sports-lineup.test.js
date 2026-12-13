'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLiveReplay } = require('../lib/sports-live-replay.js');

const starters = Array.from({ length: 11 }, (_, i) => ({ id: 'p' + i, name: 'Demo ' + i, shirtNumber: i + 1 }));
function setup() {
  const replay = createLiveReplay({ ttlMs: { homeLineup: 50, awayLineup: 100 } });
  const event = { source: 'demo', eventId: 'lineup-fixture' };
  const score = (revision, at, phase, startsAt = 100) =>
    replay.ingest({ ...event, channel: 'score', revision, observedAt: at, startsAt, phase }, at);
  const team = (channel, revision, at, status, rest = {}, startsAt = 100) =>
    replay.ingest({ ...event, channel, revision, observedAt: at, startsAt, status, ...rest }, at);
  const snap = at => replay.snapshot('demo:lineup-fixture', at)?.streams;
  return { score, team, snap };
}

test('one confirmed side does not imply the away starting XI is announced', () => {
  const { score, team, snap } = setup();
  score(1, 10, 'scheduled');
  assert.equal(snap(10).homeLineup.state, 'pending');
  team('homeLineup', 1, 20, 'confirmed', { starters, formation: '4-2-3-1', publishedAt: 18 });
  team('awayLineup', 1, 21, 'projected', { starters, bench: [] });
  assert.equal(snap(21).homeLineup.data.formation, '4-2-3-1');
  assert.equal(snap(21).homeLineup.data.publishedAt, 18);
  assert.equal(snap(21).homeLineup.data.bench, null);
  assert.equal(snap(21).awayLineup.state, 'projected');
  assert.deepEqual(snap(21).awayLineup.data.bench, []);
  score(2, 100, 'live');
  assert.equal(snap(100).awayLineup.state, 'pending');
  assert.equal(snap(100).awayLineup.data, null);
  assert.equal(snap(100).homeLineup.state, 'stale_confirmed');
  assert.equal(snap(100).homeLineup.data.starters.length, 11);
});

test('confirmation needs a new revision; stale repeats and silent downgrade are rejected', () => {
  const { score, team, snap } = setup();
  score(1, 10, 'scheduled');
  assert.equal(team('homeLineup', 1, 20, 'projected', { starters }), 'added');
  assert.equal(team('homeLineup', 1, 21, 'confirmed', { starters }), 'conflict');
  assert.equal(team('homeLineup', 2, 22, 'confirmed', { starters }), 'updated');
  assert.equal(team('homeLineup', 1, 23, 'projected', { starters }), 'stale_revision');
  assert.equal(team('homeLineup', 3, 24, 'pending'), 'lineup_downgrade');
  assert.equal(snap(24).homeLineup.state, 'confirmed');
  assert.equal(team('homeLineup', 3, 25, 'withdrawn'), 'updated');
  assert.equal(snap(25).homeLineup.state, 'withdrawn');
  assert.equal(snap(25).homeLineup.data, null);
});

test('invalid or incomplete XIs and impossible publication times remain unpublished', () => {
  const { score, team, snap } = setup();
  score(1, 10, 'scheduled');
  assert.equal(team('awayLineup', 1, 20, 'confirmed', { starters: starters.slice(1) }), 'invalid');
  assert.equal(team('awayLineup', 1, 20, 'confirmed', { starters, bench: [starters[0]] }), 'invalid');
  assert.equal(team('awayLineup', 1, 20, 'confirmed', { starters, publishedAt: 21 }), 'invalid');
  assert.equal(team('awayLineup', 1, 20, 'projected', { starters, formation: '4-4-3' }), 'invalid');
  assert.equal(snap(20).awayLineup.state, 'pending');
});

test('postponement and changed kickoff do not carry an old lineup to the new match date', () => {
  const { score, team, snap } = setup();
  score(1, 10, 'scheduled');
  team('homeLineup', 1, 20, 'confirmed', { starters });
  score(2, 30, 'postponed');
  assert.equal(snap(30).homeLineup.state, 'unavailable');
  score(3, 40, 'scheduled', 200);
  assert.equal(snap(40).homeLineup.state, 'awaiting_context');
  team('homeLineup', 2, 50, 'projected', { starters }, 200);
  assert.equal(snap(50).homeLineup.state, 'projected');
  assert.equal(snap(100).homeLineup.state, 'stale_projected');
  assert.equal(snap(100).homeLineup.data, null);
});

test('demo traces one-sided confirmation and later publication on the same fixture', () => {
  const { runFootballDemo } = require('../scripts/replay-football-match.js');
  const states = runFootballDemo().frames.slice(0, 3).map(frame => frame.lineup);
  assert.deepEqual(states, [
    { home: 'confirmed', away: 'projected' },
    { home: 'confirmed', away: 'pending' },
    { home: 'confirmed', away: 'confirmed' }
  ]);
});
