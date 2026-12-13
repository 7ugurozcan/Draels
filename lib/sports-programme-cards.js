'use strict';

const { createProgramme } = require('./sports-programme.js');

function createProgrammeCards(index, directory) {
  if (typeof directory?.get !== 'function') throw new TypeError('A fixture directory is required');
  const programme = createProgramme(index);

  function view({ sport = null, competition = null, ...window } = {}) {
    if ((sport !== null && typeof sport !== 'string') ||
        (competition !== null && typeof competition !== 'string')) throw new TypeError('Filters must use canonical IDs');
    const raw = programme.view(window);
    const sports = new Map(), competitions = new Map();
    const card = (match, state) => {
      const descriptor = directory.get(match.key);
      if (!descriptor) return null;
      if (sport !== null && descriptor.sport !== sport) return null;
      if (competition !== null && descriptor.competition.key !== competition) return null;
      sports.set(descriptor.sport, (sports.get(descriptor.sport) ?? 0) + 1);
      const entry = competitions.get(descriptor.competition.key);
      competitions.set(descriptor.competition.key, {
        key: descriptor.competition.key, sport: descriptor.sport,
        // If historical labels differ, keep the more recent descriptor revision
        // per card; use the first listed label for the aggregate facet.
        name:entry?.name ?? descriptor.competition.name, count:(entry?.count ?? 0) + 1
      });
      const score = (state === 'live' || state === 'finished') && match.homeScore !== null && match.awayScore !== null
        ? [match.homeScore, match.awayScore] : null;
      return {
        key:match.key, startTime:match.startsAt, state, sport:descriptor.sport, competition:descriptor.competition,
        home:descriptor.home, away:descriptor.away, score
      };
    };
    const cards = (list, state) => list.map(match => card(match, state ?? match.phase)).filter(Boolean);
    const displayed = raw.programme.map(day => ({ date:day.date, cards:cards(day.fixtures,'scheduled') }));
    const live = cards(raw.live,'live'), results = cards(raw.results,'finished');
    const notices = cards(raw.notices,null), awaitingUpdate = cards(raw.awaitingUpdate,'awaiting_update');
    const withoutMetadata = [...raw.programme.flatMap(day=>day.fixtures), ...raw.live, ...raw.results,
      ...raw.notices, ...raw.awaitingUpdate].filter(match=>!directory.get(match.key)).map(match=>match.key);
    return {
      mode:'programme_projection', timezone:raw.timezone, today:raw.today, programme:displayed,
      live, results, notices, awaitingUpdate, withoutMetadata,
      facets:{ sports:[...sports].map(([key,count])=>({key,count})), competitions:[...competitions.values()] }
    };
  }

  return Object.freeze({ view });
}

module.exports = { createProgrammeCards };
