'use strict';
const { eventKey } = require('./sports-fixture-index.js');

const sportIds = new Set([
  'football','basketball','volleyball','ice-hockey','handball',
  'tennis','american-football','snooker','mma','table-tennis'
]);
const clean = value => typeof value === 'string' && value.trim().length > 0 &&
  value.length <= 120 && !/[\x00-\x1f\x7f]/.test(value) ? value.trim() : null;

function teamIdentity(source, team) {
  const key = eventKey(source, team?.id);
  const name = clean(team?.name);
  return key && name ? Object.freeze({ key, name }) : null;
}

function createFixtureDirectory() {
  const records = new Map();

  function ingest(row) {
    const key = eventKey(row?.source, row?.eventId);
    if (!key || !Number.isSafeInteger(row.revision) || row.revision < 0 || !sportIds.has(row.sport)) return 'invalid';
    const competitionId = eventKey(row.source, row.competition?.id);
    const competitionName = clean(row.competition?.name);
    const home = teamIdentity(row.source, row.home);
    const away = teamIdentity(row.source, row.away);
    if (!competitionId || !competitionName || !home || !away || home.key === away.key) return 'invalid';
    const competition = Object.freeze({ key: row.sport + ':' + competitionId, name: competitionName });
    const next = Object.freeze({ key, revision:row.revision, sport:row.sport, competition, home, away });
    const prior = records.get(key);
    if (prior && prior.revision > next.revision) return 'stale';
    if (prior && prior.revision === next.revision) {
      return JSON.stringify(prior) === JSON.stringify(next) ? 'duplicate' : 'conflict';
    }
    if (prior && (prior.sport !== next.sport || prior.home.key !== next.home.key ||
                  prior.away.key !== next.away.key || prior.competition.key !== next.competition.key)) {
      return 'identity_conflict';
    }
    records.set(key, next);
    return prior ? 'updated' : 'added';
  }

  return Object.freeze({ ingest, get: key => records.get(key) ?? null });
}

module.exports = { createFixtureDirectory };
