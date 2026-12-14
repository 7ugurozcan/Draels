# Sports feed measurements (offline)

Run `node scripts/replay-feed-health.js` to see fresh → expired → recovered odds. `replay.diagnostics(fixtureKey, localNow)` is internal; it has no HTTP endpoint. Each lane reports its current visible state, accepted observations, payload changes after initialization, and observed ingest decisions. Unknown invalid-only lanes do not allocate telemetry. Counters reset on process restart. Diagnostic reads neither advance the clock nor expose payloads or credentials.

- Observation age: local now minus adapter observation time. This is what can expire an observation, not the last TCP response or repeated revision.
- Observation to receipt: ingest receipt minus adapter observation. Only comparable when timestamp domains were normalized; it is **not** stadium-event-to-provider latency.
- Accepted observation gap and receipt gap: intervals between the last two accepted snapshots. Neither is poll frequency or provider quota usage.
- A duplicate, conflict or rejected payload can affect counts without extending freshness or changing a score/price. Transport failures need separate HTTP/provider telemetry before production. No licensed live supplier, polling, wallet, Production or UI change is introduced.
