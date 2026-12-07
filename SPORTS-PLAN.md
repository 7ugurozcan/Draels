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
