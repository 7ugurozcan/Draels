// Cache policy for normalized, non-sensitive football data. No network on import.
const TTL = Object.freeze({countries:86400000, leagues:3600000, fixtures:60000, live:15000});
function cachePolicy(kind, storedAt, now = Date.now()) {
  if (!Object.hasOwn(TTL,kind) || !Number.isSafeInteger(storedAt) || !Number.isSafeInteger(now) || storedAt < 0 || now < storedAt) return 'miss';
  const age = now - storedAt;
  return age < TTL[kind] ? 'fresh' : age < TTL[kind]*4 ? 'stale' : 'miss';
}
module.exports = {cachePolicy,TTL};
