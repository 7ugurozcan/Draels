// Offline normalization; no network or provider credentials.
const id = v => Number.isSafeInteger(v) && v > 0 ? v : null;
const label = v => typeof v === 'string' && v.trim() ? v.trim() : null;
const score = v => Number.isSafeInteger(v) && v >= 0 ? v : null;
function normalizeFixture(row) {
  const f = row?.fixture, l = row?.league, h = row?.teams?.home, a = row?.teams?.away;
  if (![f?.id,l?.id,h?.id,a?.id].every(v => id(v) !== null)) return null;
  const date = typeof f.date === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(f.date) ? Date.parse(f.date) : NaN;
  return {id:f.id, startsAt:Number.isFinite(date)?new Date(date).toISOString():null,
    league:{id:l.id,name:label(l.name),country:label(l.country)},
    home:{id:h.id,name:label(h.name),score:score(row.goals?.home)},
    away:{id:a.id,name:label(a.name),score:score(row.goals?.away)},
    status:label(f.status?.short)};
}
module.exports = {normalizeFixture};
