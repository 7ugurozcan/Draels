# Football integration — private demo
- [x] Fail-closed status handler
- [x] Draft transactional quota SQL (not applied)
- [ ] Approve and provision private durable storage; grant only server role
- [ ] Verify provider reset policy and rate window; fixed UTC minute draft may need rolling-window replacement
- [ ] Test concurrent reservations, limits, rollover, initial-scope enforcement and failure handling against actual database
- [ ] Add shared cache and distributed request coalescing
- [ ] Verify protected preview and runtime credentials without disclosure
- [ ] Test status then data endpoints, maximum 30 initial requests; record counts, errors, seasons and freshness
- [ ] Verify publication rights before exposing real data
No upstream requests until all safety prerequisites are verified. Initial scope must be enforced server-side, never supplied by public clients.

## Status adapter
- Server-only status adapter drafted; no HTTP route, no runtime wiring. Neon reservation function installed; sequential minute and initial-cap tests passed in rolled-back transactions. Concurrent tests, shared cache, private runtime verification and preview still pending. No upstream calls.

- Added offline node:test regression suite for status adapter; run `node --test tests/football-status.test.js`. Execution pending; no upstream calls.

- Added dependency-injected SQL reservation bridge. Runtime database client, private access, concurrency/cache and deployment remain pending. No upstream calls.

- Composed internal preview-only connection check with SQL reservation bridge. No HTTP route or live client configured. Private authentication, shared cache, concurrent tests and deployment remain required. No upstream calls.

- Added preview-only read-only database readiness endpoint and Neon driver dependency. Deployment and runtime verification pending. No provider requests.

## 2026-12-07 — connection regression coverage
- Added offline tests for preview/private gates, strict SQL reservation results, reservation-before-provider ordering and database failure. No real provider calls. Test execution pending; source read-back required. Shared cache, authenticated runtime and verified preview remain open.

## 2026-12-07 — revised execution plan (supersedes earlier connectivity blockers)
User-reported protected Preview test at 8832c92: /status 200 (1,120ms), /countries 200 (171,104ms), /leagues 200 (1254,212ms), /fixtures?date=2026-12-07 200 (116,107ms), /fixtures?live=all 200 (0,104ms). Five calls, 95 remaining. Free active. Empty live result is not proof of live coverage. Independent score comparison and rights pending. Reported Neon audit reservation one winner and cache roundtrip; general quota concurrency untested. Reported reset 03:00 Turkey (00:00 UTC); verify official policy before changing conservative rolling limits.
- [x] Reported private runtime connectivity and five endpoint smoke tests
- [ ] Audit test endpoint exposure and disable unnecessary diagnostic routes safely
- [ ] Reconcile schema and enforce atomic shared quota, initial total cap 30 including reported five, rolling 10/min and 100/day; no automatic cap reset
- [ ] Shared cache with distributed coalescing, TTL, stale fallback and sanitized errors; test with mocks and DB
- [ ] Normalize fixture, league, country, team identifiers, time zones, null scores and status; offline tests first
- [ ] Integrate private read-only fixture UI, then standings, team details, events, stats, lineups, H2H, players, transfers, injuries and rankings
- [ ] Validate target league seasons and live accuracy against independent sources when live matches exist
- [ ] Informational odds/predictions only, no wagering or transaction features; mock until verified
- [ ] Verify commercial/data/logo rights before public distribution
- [ ] Record each actual request, cache hit, remaining quota, freshness and test evidence; no scheduled live polling by default
No new provider calls in this plan update. Use only protected Preview; production forbidden.

## 2026-12-07 — retire one-time provider audit
- Reviewed audit route: host/origin checks alone are not independent authentication. Five-call smoke test already reported complete. Retired route unconditionally returns 404, no credentials, cache or upstream access; added offline regression test. Existing historical deployments are not changed; protection/retention and new Preview runtime verification remain pending. No provider calls. Next: reconcile quota SQL and cache policy.

## 2026-12-07 — minimize readiness disclosure
- Commit 9ce3e6a490d15103ac4df07e92a26961c8c57ba7 removes schema, privilege and provider configuration fields from the preview readiness response and removes two diagnostic SQL queries. Exact GitHub read-back passed. Isolated Node 22 checks passed: POST preview 405, GET production 404, GET preview without available DB module 503; no-store verified. Successful database path and protected Preview runtime not tested. No provider requests or production/account-wallet changes. Next: reconcile quota schema and shared cache policy.

## 2026-12-07 — fixture normalization baseline
- Commit 130fffc2c4cd9a14d990021c5e3706344cf6d8e4 adds offline fixture normalization. Node 22.16.0: five assertions passed (UTC offset, zero score, null score, invalid ID, missing timezone); exact GitHub read-back passed. Not wired into runtime or UI. Quota draft still differs from no-argument runtime bridge; migration and shared cache remain pending. No provider calls or production/account-wallet changes.

## 2026-12-07 — local request coalescing
- Added process-local single-flight helper (de870da573f7f6676e64758cebeadea570cc373b) and three node:test cases (5069527d39fd52a08962ff297cbae9d6f7c8027d). Exact read-back passed for both. Runtime tests not executed this turn. Not distributed, not wired into runtime; durable cache TTL, lease/coalescing and quota migration remain pending. No provider calls or production/account-wallet changes.
