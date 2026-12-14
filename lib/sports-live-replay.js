'use strict';

const { normalizeFootballStats } = require('./football-match-stats.js');
const { normalizeFootballEvents } = require('./football-match-events.js');
const { createFeedHealth } = require('./sports-feed-health.js');
const { createFixtureIndex, eventKey } = require('./sports-fixture-index.js');
const { normalizeLineup, lineupState } = require('./sports-lineup.js');
const lineupChannels = ['homeLineup', 'awayLineup'];
const channels = ['score', 'odds', 'stats', 'events', 'footballStats', ...lineupChannels];
const phases = new Set(['scheduled', 'live', 'finished', 'postponed', 'cancelled', 'abandoned']);
const maxDate = 8640000000000000;
const isInt = n => Number.isSafeInteger(n) && n >= 0;
const isTime = n => isInt(n) && n <= maxDate;
const validId = s => typeof s === 'string' && /^[a-z][a-z0-9_-]{0,63}$/.test(s);
const sortKeys = (a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;

function normalize(channel, row) {
  if (channel === 'events') return normalizeFootballEvents(row);
  if (channel === 'footballStats') return normalizeFootballStats(row);
  if (lineupChannels.includes(channel)) return normalizeLineup(row);
  if (channel === 'score') {
    const { phase, startsAt, homeScore = null, awayScore = null, minute = null } = row;
    if (!phases.has(phase) || !isTime(startsAt) ||
        ![homeScore, awayScore, minute].every(x => x === null || isInt(x)) ||
        ((homeScore === null) !== (awayScore === null)) ||
        (phase === 'scheduled' && [homeScore, awayScore, minute].some(x => x !== null))) return null;
    return { phase, startsAt, homeScore, awayScore, minute };
  }
  if (channel === 'odds') {
    if (!['live', 'scheduled'].includes(row.phase) || !['open', 'suspended', 'closed'].includes(row.status) ||
        !Array.isArray(row.prices) || row.prices.length > 256 ||
        (row.status === 'open' ? !row.prices.length : !!row.prices.length)) return null;
    const ids = new Set();
    const prices = [];
    for (const item of row.prices) {
      if (!validId(item?.id) || ids.has(item.id) || !Number.isFinite(item.decimal) || item.decimal <= 1) return null;
      ids.add(item.id);
      prices.push([item.id, item.decimal]);
    }
    return { phase: row.phase, status: row.status, prices: prices.sort(sortKeys).map(([id, decimal]) => ({ id, decimal })) };
  }
  if (!row.values || typeof row.values !== 'object' || Array.isArray(row.values)) return null;
  const entries = Object.entries(row.values);
  if (!entries.length || entries.length > 100 || entries.some(([id, n]) => !validId(id) || !Number.isFinite(n) || n < 0)) return null;
  return { values: Object.fromEntries(entries.sort(sortKeys)) };
}

function createLiveReplay({ ttlMs = {} } = {}) {
  const ttl = { score: 30000, odds: 10000, stats: 60000, events: 30000, footballStats: 30000, homeLineup: 900000, awayLineup: 900000, ...ttlMs };
  if (!channels.every(k => isInt(ttl[k]) && ttl[k] > 0)) throw new TypeError('TTL must be positive integer milliseconds');
  const index = createFixtureIndex();
  const streams = new Map();
  const health = createFeedHealth();
  let now = -1;

  function ingest(row, receivedAt) {
    const key = eventKey(row?.source, row?.eventId);
    const { channel, revision, observedAt } = row || {};
    if (!key || !channels.includes(channel) || !isInt(revision) ||
        !isTime(receivedAt) || receivedAt < now || !isTime(observedAt) || observedAt > receivedAt) return 'invalid';
    now = receivedAt;
    const payload = normalize(channel, row);
    const streamKey = key + ':' + channel;
    if (!payload) {
      health.record(streamKey,'invalid_payload',{receivedAt});
      return 'invalid';
    }
    const prior = streams.get(streamKey);
    const signature = JSON.stringify(payload);
    const finish = result => { health.record(streamKey,result,{receivedAt,observedAt,signature}); return result; };
    if (prior && revision < prior.revision) return finish('stale_revision');
    if (prior && revision === prior.revision) {
      if (prior.signature === signature) return finish('duplicate');
      if (channel === 'events' || channel === 'footballStats') prior.conflicted = true;
      return finish('conflict');
    }
    if (prior && observedAt < prior.observedAt) return finish('regressed_time');
    if (lineupChannels.includes(channel) && prior?.payload.status === 'confirmed' &&
        prior.payload.startsAt === payload.startsAt && ['projected', 'pending'].includes(payload.status)) return finish('lineup_downgrade');
    if (channel === 'score') {
      const result = index.ingest({ ...payload, source: row.source, eventId: row.eventId, revision });
      if (result !== 'added' && result !== 'updated') return finish(result);
    }
    streams.set(streamKey, { revision, observedAt, receivedAt, signature, payload });
    return finish(prior ? 'updated' : 'added');
  }

  function snapshot(key, at) {
    if (!isTime(at) || at < now) throw new RangeError('Snapshot clock cannot precede replay clock');
    const fixture = index.get(key);
    if (!fixture) return null;
    const output = { fixture, streams: {} };
    for (const channel of channels) {
      const item = streams.get(key + ':' + channel);
      let state = !item ? 'missing' : at - item.observedAt >= ttl[channel] ? 'stale' : 'fresh';
      if (channel === 'events' || channel === 'footballStats') {
        if (['postponed', 'cancelled', 'scheduled'].includes(fixture.phase)) state = 'unavailable';
        else if (item && item.payload.startsAt !== fixture.startsAt) state = 'awaiting_context';
        else if (item?.conflicted) state = 'conflict';
      }
      if (lineupChannels.includes(channel)) state = lineupState(item, fixture, at, ttl[channel]);
      if (channel === 'odds') {
        if (!['live', 'scheduled'].includes(fixture.phase)) state = 'closed';
        else if (item && item.payload.phase !== fixture.phase) state = 'awaiting_context';
        else if (item && item.payload.status !== 'open') state = item.payload.status;
        else if (state === 'fresh') {
          const score = streams.get(key + ':score');
          // Do not relabel pre-transition prices as live, or rely on an expired live score.
          if (item.observedAt < score.observedAt ||
              (fixture.phase === 'live' && at - score.observedAt >= ttl.score)) state = 'awaiting_context';
        }
      }
      output.streams[channel] = {
        state, revision: item?.revision ?? null, observedAt: item?.observedAt ?? null,
        receivedAt: item?.receivedAt ?? null,
        data: item && (['fresh', 'confirmed', 'projected', 'stale_confirmed'].includes(state) || (channel === 'score' && state === 'stale') || (['events','footballStats'].includes(channel) && state === 'stale' && fixture.phase === 'finished')) ? JSON.parse(item.signature) : null
      };
    }
    return output;
  }

  function diagnostics(key, at) {
    const current = snapshot(key, at);
    if (!current) return null;
    return Object.fromEntries(channels.map(channel => [
      channel, health.view(key + ':' + channel, at, current.streams[channel].state)
    ]));
  }

  return Object.freeze({ ingest, snapshot, diagnostics, list: index.list });
}

module.exports = { createLiveReplay };
