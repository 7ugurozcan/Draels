'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLiveReplay } = require('../lib/sports-live-replay.js');

const harness = (ttlMs) => {
  const replay = createLiveReplay({ ttlMs });
  const event = { source: 'demo', eventId: 'fixture-01' };
  const score = (revision, observedAt, phase, data = {}, at = observedAt) =>
    replay.ingest({ ...event, channel: 'score', revision, observedAt, phase, startsAt: 1000, ...data }, at);
  const odds = (revision, observedAt, options = {}, at = observedAt) =>
    replay.ingest({ ...event, channel: 'odds', revision, observedAt, phase: 'live', status: 'open', prices: [{ id: 'home', decimal: 1.95 }], ...options }, at);
  const stats = (revision, observedAt, values, at = observedAt) =>
    replay.ingest({ ...event, channel: 'stats', revision, observedAt, values }, at);
  return { score, odds, stats, replay, snapshot: at => replay.snapshot('demo:fixture-01', at) };
};
test('one fixture from schedule to live to result; old phase odds fail closed', () => {
  const { score, odds, replay, snapshot } = harness();
  assert.equal(score(1, 100, 'scheduled'), 'added');
  assert.equal(odds(1, 200, { phase: 'scheduled' }), 'added');
  assert.equal(snapshot(200).streams.odds.state, 'fresh');
  assert.equal(score(2, 1000, 'live', { homeScore: 0, awayScore: 0, minute: 1 }), 'updated');
  assert.equal(snapshot(1000).streams.odds.state, 'awaiting_context');
  assert.equal(snapshot(1000).streams.odds.data, null);
  assert.equal(odds(2, 1150, { phase: 'scheduled' }), 'updated');
  assert.equal(snapshot(1150).streams.odds.data, null);
  assert.equal(odds(3, 1200), 'updated');
  assert.equal(snapshot(1200).streams.odds.data.prices[0].decimal, 1.95);
  assert.equal(score(3, 4000, 'finished', { homeScore: 1, awayScore: 0 }), 'updated');
  assert.equal(snapshot(4000).streams.odds.state, 'closed');
  assert.equal(replay.list().length, 1);
});
test('each feed expires independently and recovery requires a new observation', () => {
  const { score, odds, stats, snapshot } = harness({ score: 30, odds: 10, stats: 60 });
  score(1, 100, 'live', { homeScore: 2, awayScore: 1 });
  odds(1, 101);
  stats(1, 102, { 'shots-home': 0 });
  assert.equal(snapshot(110).streams.odds.state, 'fresh');
  assert.equal(snapshot(111).streams.odds.state, 'stale');
  assert.equal(snapshot(111).streams.stats.data.values['shots-home'], 0);
  assert.equal(odds(1, 112), 'duplicate');
  assert.equal(snapshot(112).streams.odds.state, 'stale');
  assert.equal(odds(2, 120), 'updated');
  assert.equal(snapshot(120).streams.odds.state, 'fresh');
  odds(3, 127);
  assert.equal(snapshot(130).streams.odds.state, 'awaiting_context');
  assert.equal(snapshot(130).streams.score.data.homeScore, 2);
  score(2, 131, 'live', { homeScore: 2, awayScore: 1 });
  assert.equal(snapshot(131).streams.odds.state, 'awaiting_context');
  odds(4, 132);
  assert.equal(snapshot(132).streams.odds.state, 'fresh');
});
test('replays, conflict and chronological regression never replace the snapshot', () => {
  const { score, odds, snapshot } = harness();
  score(4, 1000, 'live');
  odds(4, 1010);
  assert.equal(odds(3, 1020), 'stale_revision');
  assert.equal(odds(4, 1021, { prices: [{ id: 'home', decimal: 2 }] }), 'conflict');
  assert.equal(odds(5, 1009, {}, 1022), 'regressed_time');
  assert.equal(odds(5, 1024, {}, 1023), 'invalid');
  assert.equal(snapshot(1023).streams.odds.data.prices[0].decimal, 1.95);
});
test('missing inputs, invalid prices and market suspension are separate states', () => {
  const { score, odds, stats, snapshot } = harness();
  assert.equal(snapshot(100), null);
  assert.equal(score(1, 100, 'scheduled', { homeScore: 0, awayScore: 0 }), 'invalid');
  score(1, 101, 'live', { homeScore: 0, awayScore: 0 });
  assert.equal(snapshot(101).streams.stats.state, 'missing');
  assert.equal(stats(1, 102, { 'passes-home': -1 }), 'invalid');
  assert.equal(odds(1, 102, { prices: [{ id: 'home', decimal: 1 }] }), 'invalid');
  assert.equal(odds(1, 103, { status: 'suspended', prices: [] }), 'added');
  assert.equal(snapshot(103).streams.odds.state, 'suspended');
  assert.equal(snapshot(103).streams.odds.data, null);
});
test('newer version can correct a final result, and output cannot mutate history', () => {
  const { score, snapshot } = harness();
  score(1, 100, 'finished', { homeScore: 3, awayScore: 2 });
  snapshot(100).streams.score.data.homeScore = 5;
  assert.equal(snapshot(100).streams.score.data.homeScore, 3);
  assert.equal(score(2, 101, 'finished', { homeScore: 2, awayScore: 2 }), 'updated');
  assert.equal(snapshot(101).fixture.homeScore, 2);
});
test('failed initial connection can be recognized without inventing a score or clock', () => {
  const { odds, score, snapshot } = harness();
  odds(1, 100);
  assert.equal(snapshot(101), null);
  score(1, 102, 'live');
  assert.equal(snapshot(102).streams.score.data.homeScore, null);
  assert.equal(snapshot(102).streams.odds.state, 'awaiting_context');
  assert.throws(() => snapshot(99), RangeError);
});

test('football demo never carries a price across suspension, outage or the final whistle', () => {
  const { runFootballDemo } = require('../scripts/replay-football-match.js');
  const demo = runFootballDemo();
  assert.equal(demo.mode, 'synthetic_offline');
  assert.equal(new Set(demo.frames.map(frame => frame.key)).size, 1);
  assert.deepEqual(demo.frames.map(frame => [frame.oddsState, frame.homeWin]), [
    ['fresh', 2.05], ['awaiting_context', null], ['fresh', 2.1], ['suspended', null],
    ['stale', null], ['fresh', 1.71], ['closed', null]
  ]);
});
