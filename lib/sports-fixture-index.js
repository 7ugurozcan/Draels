'use strict';

// Internal replay contract; adapters must supply one stable namespace and event ID
// across pre-match, live and result feeds. No cross-provider guessing.
const phases = new Set(['scheduled', 'live', 'finished', 'postponed', 'cancelled', 'abandoned']);
const has = (x, k) => Object.prototype.hasOwnProperty.call(x, k);

function eventKey(source, eventId) {
  if (typeof source !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(source) ||
      typeof eventId !== 'string' || !/^[A-Za-z0-9_-]{1,96}$/.test(eventId)) return null;
  return source + ':' + eventId;
}

function createFixtureIndex() {
  const fixtures = new Map();

  function ingest(row) {
    const key = eventKey(row?.source, row?.eventId);
    if (!key || !Number.isSafeInteger(row.revision) || row.revision < 0 ||
        !phases.has(row.phase) || !Number.isSafeInteger(row.startsAt) ||
        row.startsAt < 0 || row.startsAt > 8640000000000000) return 'invalid';

    const scores = {};
    for (const field of ['homeScore', 'awayScore']) {
      const val = has(row, field) ? row[field] : null;
      if (val !== null && (!Number.isSafeInteger(val) || val < 0)) return 'invalid';
      scores[field] = val;
    }

    const prior = fixtures.get(key);
    const entry = Object.freeze({
      key, source: row.source, eventId: row.eventId, revision: row.revision,
      phase: row.phase, startsAt: row.startsAt, ...scores
    });
    if (prior && prior.revision > entry.revision) return 'stale';
    if (prior && prior.revision === entry.revision) {
      return Object.keys(entry).every(field => entry[field] === prior[field]) ? 'duplicate' : 'conflict';
    }

    fixtures.set(key, entry);
    return prior ? 'updated' : 'added';
  }

  function list({ phase, from, until } = {}) {
    if ((phase !== undefined && !phases.has(phase)) ||
        (from !== undefined && !Number.isSafeInteger(from)) ||
        (until !== undefined && !Number.isSafeInteger(until)) ||
        (from !== undefined && until !== undefined && until < from)) return [];

    return [...fixtures.values()].filter(item =>
      (phase === undefined || phase === item.phase) &&
      (from === undefined || from <= item.startsAt) &&
      (until === undefined || item.startsAt < until)
    ).sort((a, b) => a.startsAt - b.startsAt || (a.key > b.key ? 1 : a.key < b.key ? -1 : 0));
  }

  return Object.freeze({ ingest, list, get: key => fixtures.get(key) });
}
module.exports = { createFixtureIndex, eventKey };
