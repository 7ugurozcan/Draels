# Draels demo roadmap

Scope: only Draels; no Work/Codex, real wagers, wallet transactions or production domain.

## Verified baseline
- Development branch: feat/parol-assets; baseline c362ed7f252c62be85ddec9ae923a1472e3e4ff9.
- User supplied official orange dragon on red circle on 2026-12-06. Preserve original artwork; replace temporary branding when binary upload is possible.

## Next milestones
- [ ] Audit source and consolidate design tokens
- [ ] Complete discovery, sports, match detail, social profiles
- [ ] Integrate official logo asset
- [ ] Verify search, filters, watchlist and non-transactional wallet demo
- [ ] Responsive, keyboard, reduced-motion and performance checks
- [ ] Browser tests with recorded evidence
- [ ] Vercel preview only, verify URL
- [ ] Final acceptance review

Do not announce readiness until tests and preview are verified. Record actual commits and test evidence each run. No browser tests or deployment verified in this update.

## 2026-12-06 — community profile preview
- Source tree and prior roadmap reviewed. Added fictional profile dialog and explicit Wallet demo label; commits 012323c02732d55bbfd1957ca2316d8409344eb1, 0264f9b810fe49c732c5b26a67304a622b9c23a3, 31cee1cd1e9586a12552802af264b24611900076.
- Read-back static check: five profile DOM IDs match JavaScript selectors: PASS. No browser execution performed; keyboard focus and responsive layout still require runtime verification.
- Official image not uploaded this run. Preview not deployed. Next: match detail, logo integration, browser tests and preview.

## 2026-12-06 — match detail
- Read-only demo match detail dialog, score and status, keyboard-visible button. Commits c273f780f364fc7e47861bb4590cf4dda80da0a5, fb91ca2dc3645612e63f5d91dd2cc9b54e875351, d3b64a6c90af7407a84f4f59452559725b69d8a7.
- GitHub read-back selector check: PASS. Browser runtime not tested. Official logo and preview still pending. No production changes.

## 2026-12-06 — wallet simulation and accessibility
- Explicit simulated Solana balance/network and disconnected state; removed misleading Live navigation label. Commit b4c2312cfc5616ad3b02f684d69f90b368d46a2a.
- Validate persisted watchlist array and restore dialog opener focus. Commit 49f44b853b304d3fbd649b1194534ec14542f285.
- GitHub exact source read-back and literal ID selector existence checks: PASS. Browser execution not performed.
- Vercel project name search for draels returned zero projects in current scope; no deployment created. Check team scope/repo linkage next. Official logo still pending.

## 2026-12-06 — design and chart refinement
- Existing source tree and head 2cec6e8 reviewed. Consolidated accent/surface tokens, squared team badges, per-match illustrative momentum series and endpoint markers. Browser tests pending.
- Prior Vercel deployment dpl_86mB5ij8h3yUyteoApsicCbPQMUA reported READY; provider classified first deployment as production despite intended preview. No custom domain connected. User confirmed viewing the demo. Future deployments must explicitly target preview.

## 2026-12-07 — football integration safety baseline
- Added api/status.js, commit 6b8c96157cc9899adc1b2f403def5a4aa5440f53. Fail-closed mock status; no secret access or upstream requests. Exact read-back and isolated handler GET 503 / POST 405 checks passed. Not a real provider connection test.
- Durable atomic quota/cache, private preview access and provider reset verification remain prerequisites. Limits: 30 initial, 100/day, 10/minute. No sports plan previously present. Existing UI untouched. Preview deployment not yet verified.

## 2026-12-07 — match detail momentum
- Added per-match illustrative momentum chart to existing match dialog, reusing the card series and clearing previous paths on open. No wallet, logo or provider changes.
- Static patch checks passed; browser and preview verification pending. Real API remains disabled.

## 2026-12-07 — search refinement
- Search now matches multiple words in any order, ignores repeated whitespace and normalizes accents/Turkish dotted and dotless I. Sport filter remains combined with search.
- Five isolated matching cases passed; browser and preview tests pending. No API or wallet changes.

## 2026-12-07 — durable quota design
- Added SPORTS-PLAN.md and proposed transactional PostgreSQL quota schema under docs. Not provisioned, executed or connected; runtime remains fail-closed. No provider requests. Database concurrency and rolling-window policy require validation.

## 2026-12-07 — connection regression coverage
- Added offline tests for preview/private gates, strict SQL reservation results, reservation-before-provider ordering and database failure. No real provider calls. Test execution pending; source read-back required. Shared cache, authenticated runtime and verified preview remain open.

## 2026-12-07 — revised master checklist (supersedes earlier pending status)
User supplied protected Preview test report for 8832c92: five HTTP 200 responses, 95/100 remaining, 171 countries, 1254 leagues, 116 daily fixtures, zero live fixtures. Reported automatic Git Preview, DB readiness, one-winner concurrent audit reservation and cache round trip. Not independently rerun in this update.
- [x] Reported real provider connectivity and Git Preview pipeline
- [ ] Audit fixed test routes, authentication, least privilege, shared cache/coalescing and quota concurrency before broader access
- [ ] Reconcile SQL migration with deployed schema; verify provider UTC reset, retain initial 30 total cap (including five reported calls), 100/day and 10/minute
- [ ] Normalize fixture/league/team data, UTC display, missing values, stale/error states; fixture-based offline tests
- [ ] Private preview sports UI: daily fixtures, country/league filters, team profiles, match details, standings, statistics, live freshness labels; mock fallback
- [ ] Verify data and logo publication rights before public exposure; no real betting or financial operations
- [ ] Official logo, design system, discovery, search/watchlist, responsive and accessible UI
- [ ] Social Pulse: profiles, follows, likes, comments, polls, leaderboards, clubs and rooms (demo)
- [ ] Coordinate separate account/wallet demo task without overlapping files
- [ ] Browser/mobile/desktop, accessibility, performance, regression and protected Preview acceptance tests
- [ ] Final review with evidence and preview URL
Each run must implement a concrete independent change, verify commit/readback and record actual tests. Do not repeatedly consume provider quota for hourly development.

## 2026-12-07 — retire one-time provider audit
- Reviewed audit route: host/origin checks alone are not independent authentication. Five-call smoke test already reported complete. Retired route unconditionally returns 404, no credentials, cache or upstream access; added offline regression test. Existing historical deployments are not changed; protection/retention and new Preview runtime verification remain pending. No provider calls. Next: reconcile quota SQL and cache policy.

## 2026-12-07 — minimize readiness disclosure
- Commit 9ce3e6a490d15103ac4df07e92a26961c8c57ba7 removes schema, privilege and provider configuration fields from the preview readiness response and removes two diagnostic SQL queries. Exact GitHub read-back passed. Isolated Node 22 checks passed: POST preview 405, GET production 404, GET preview without available DB module 503; no-store verified. Successful database path and protected Preview runtime not tested. No provider requests or production/account-wallet changes. Next: reconcile quota schema and shared cache policy.

## 2026-12-07 — fixture normalization baseline
- Commit 130fffc2c4cd9a14d990021c5e3706344cf6d8e4 adds offline fixture normalization. Node 22.16.0: five assertions passed (UTC offset, zero score, null score, invalid ID, missing timezone); exact GitHub read-back passed. Not wired into runtime or UI. Quota draft still differs from no-argument runtime bridge; migration and shared cache remain pending. No provider calls or production/account-wallet changes.

## 2026-12-07 — local request coalescing
- Added process-local single-flight helper (de870da573f7f6676e64758cebeadea570cc373b) and three node:test cases (5069527d39fd52a08962ff297cbae9d6f7c8027d). Exact read-back passed for both. Runtime tests not executed this turn. Not distributed, not wired into runtime; durable cache TTL, lease/coalescing and quota migration remain pending. No provider calls or production/account-wallet changes.
