'use strict';
const { createLiveReplay } = require('../lib/sports-live-replay.js');

function runFootballDemo() {
  const replay = createLiveReplay({ ttlMs: { odds: 5000 } });
  const event = { source: 'demo', eventId: 'match-001' };
  const key = 'demo:match-001';
  const startsAt = 60000;
  const score = (revision, observedAt, phase, fields = {}) =>
    replay.ingest({ ...event, channel: 'score', revision, observedAt, phase, startsAt, ...fields }, observedAt);
  const market = (revision, observedAt, status, decimal, phase = 'live') =>
    replay.ingest({ ...event, channel: 'odds', revision, observedAt, phase, status,
      prices: status === 'open' ? [{ id: 'home-win', decimal }] : [] }, observedAt);
  const demoStarters = Array.from({ length: 11 }, (_, i) => ({ id: 'demo-' + i, name: 'Demo ' + (i + 1) }));
  const lineup = (channel, revision, observedAt, status) =>
    replay.ingest({ ...event, channel, revision, observedAt, status, startsAt, starters: demoStarters }, observedAt);
  const frames = [];
  const capture = (label, at) => {
    const { fixture, streams } = replay.snapshot(key, at);
    frames.push({ label, at, key, phase: fixture.phase, score: [fixture.homeScore, fixture.awayScore],
      scoreState: streams.score.state, oddsState: streams.odds.state,
      lineup: { home: streams.homeLineup.state, away: streams.awayLineup.state },
      homeWin: streams.odds.data?.prices[0]?.decimal ?? null });
  };
  score(1, 57000, 'scheduled');
  market(1, 58000, 'open', 2.05, 'scheduled');
  lineup('homeLineup', 1, 58000, 'confirmed');
  lineup('awayLineup', 1, 58000, 'projected');
  capture('prematch', 58000);
  score(2, 60000, 'live', { homeScore: 0, awayScore: 0, minute: 0 });
  capture('kickoff_waiting_for_live_prices', 60000);
  lineup('awayLineup', 2, 60900, 'confirmed');
  market(2, 61000, 'open', 2.10);
  capture('live', 61000);
  market(3, 63000, 'suspended');
  score(3, 64000, 'live', { homeScore: 1, awayScore: 0, minute: 1 });
  capture('goal_suspended', 64000);
  market(4, 65000, 'open', 1.70);
  capture('outage', 70000);
  market(5, 71000, 'open', 1.71);
  capture('reconnected', 71000);
  score(4, 5600000, 'finished', { homeScore: 1, awayScore: 0 });
  capture('final', 5600000);
  return { mode: 'synthetic_offline', matchKey: 'Football|Arsenal|Chelsea', frames };
}

if (require.main === module) console.log(JSON.stringify(runFootballDemo(), null, 2));
module.exports = { runFootballDemo };
