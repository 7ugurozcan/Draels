'use strict';

const dayMs = 86400000;
const maxTime = 8640000000000000;
const timezone = 'Europe/Istanbul';
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone, calendar: 'iso8601', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit'
});

function dayIndex(instant) {
  if (!Number.isSafeInteger(instant) || instant < 0 || instant > maxTime) return null;
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
  const day = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / dayMs;
  return Number.isSafeInteger(day) ? day : null;
}

function keyOfDay(day) {
  return new Date(day * dayMs).toISOString().split('T')[0];
}

// The replay/index is the authority for identity; this is only a read projection.
function createProgramme(index) {
  if (typeof index?.list !== 'function') throw new TypeError('A fixture index/list is required');

  // `now` sets the calendar window; the supplied index must already contain
  // the desired as-of revisions. This function does not roll back snapshots.
  function view({ now, days = 31, resultDays = 2 } = {}) {
    const today = dayIndex(now);
    if (today === null || !Number.isInteger(days) || days < 1 || days > 31 ||
        !Number.isInteger(resultDays) || resultDays < 1 || resultDays > 31 ||
        today + days - 1 > maxTime / dayMs) throw new RangeError('Invalid programme window');

    const byDay = new Map(Array.from({ length: days }, (_, i) => [today + i, []]));
    const live = [], results = [], notices = [], awaitingUpdate = [];
    const resultStart = today - (resultDays - 1);
    for (const match of index.list()) {
      if (match.phase === 'live') {
        // Include matches started before midnight. Freshness belongs to the feed layer.
        live.push(match);
        continue;
      }
      const matchDay = dayIndex(match.startsAt);
      if (matchDay === null) continue;
      if (match.phase === 'scheduled') {
        if (match.startsAt < now) {
          if (matchDay >= resultStart) awaitingUpdate.push(match);
        } else if (byDay.has(matchDay)) byDay.get(matchDay).push(match);
      } else if (match.phase === 'finished' && matchDay >= resultStart && match.startsAt <= now) {
        results.push(match);
      } else if (['postponed', 'cancelled', 'abandoned'].includes(match.phase) &&
                 matchDay >= resultStart && matchDay < today + days) {
        notices.push(match);
      }
    }
    results.reverse();
    return {
      timezone, today: keyOfDay(today),
      programme: [...byDay.entries()].map(([day, fixtures]) => ({ date: keyOfDay(day), fixtures })),
      live, results, notices, awaitingUpdate
    };
  }

  return Object.freeze({ view });
}

module.exports = { createProgramme };
