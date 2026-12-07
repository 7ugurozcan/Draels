// Dependency-injected PostgreSQL reservation bridge; no network on import.
function createReservation(sql) {
  if (typeof sql !== 'function') throw new TypeError('SQL client required');
  return async function reserve() {
    const rows = await sql`SELECT public.reserve_football_request() AS allowed`;
    return Array.isArray(rows) && rows.length === 1 && rows[0].allowed === true;
  };
}
module.exports = {createReservation};
