'use strict';

const rosterStatuses = new Set(['pending', 'projected', 'confirmed', 'withdrawn']);
const idPattern = /^[A-Za-z0-9_-]{1,96}$/;
const roles = new Set(['GK', 'DF', 'MF', 'FW']);

function normalizeLineup(row) {
  const { status, startsAt, publishedAt = null, formation = null, starters = null, bench = null } = row;
  const time = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
  if (!rosterStatuses.has(status) || !time(startsAt) ||
      (publishedAt !== null && (!time(publishedAt) || publishedAt > row.observedAt)) ||
      (formation !== null && (typeof formation !== 'string' || !/^[1-9](?:-[1-9]){1,4}$/.test(formation) ||
         formation.split('-').reduce((sum, value) => sum + Number(value), 0) !== 10))) return null;
  if (status === 'pending' || status === 'withdrawn') {
    if (formation !== null || starters !== null || bench !== null) return null;
    return { status, startsAt, publishedAt, formation, starters, bench };
  }
  if (!Array.isArray(starters) || starters.length !== 11 ||
      (bench !== null && (!Array.isArray(bench) || bench.length > 25))) return null;
  const seenIds = new Set();
  const seenNumbers = new Set();
  function players(list) {
    const output = [];
    for (const row of list) {
      const { id, name, shirtNumber = null, position = null } = row || {};
      if (typeof id !== 'string' || !idPattern.test(id) || seenIds.has(id) ||
          typeof name !== 'string' || !name.trim() || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name) ||
          (shirtNumber !== null && (!Number.isInteger(shirtNumber) || shirtNumber < 1 || shirtNumber > 99 || seenNumbers.has(shirtNumber))) ||
          (position !== null && !roles.has(position))) return null;
      seenIds.add(id);
      if (shirtNumber !== null) seenNumbers.add(shirtNumber);
      output.push({ id, name: name.trim(), shirtNumber, position });
    }
    return output;
  }
  const validStarters = players(starters);
  const validBench = bench === null ? null : players(bench);
  if (!validStarters || (bench !== null && !validBench)) return null;
  return { status, startsAt, publishedAt, formation, starters: validStarters, bench: validBench };
}

function lineupState(item, fixture, at, ttl) {
  if (fixture.phase === 'postponed' || fixture.phase === 'cancelled') return 'unavailable';
  if (!item) return 'pending';
  if (item.payload.startsAt !== fixture.startsAt) return 'awaiting_context';
  const { status } = item.payload;
  if (status === 'projected' && fixture.phase !== 'scheduled') return 'pending';
  if ((status === 'confirmed' || status === 'projected') && at - item.observedAt >= ttl) return 'stale_' + status;
  return status;
}

module.exports = { normalizeLineup, lineupState };
