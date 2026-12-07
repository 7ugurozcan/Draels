# Draels Account & Wallet — DEMO roadmap

Baseline: feat/parol-assets @ 110502ba9465a07f2c99c3676778e0a906842809 (2026-12-06). Separate branch feat/account-wallet-demo; do not edit the sports/social branch or merge automatically. Existing static HTML/CSS/JS, fictional wallet modal, local watchlist, Vercel noindex headers. No existing authenticated backend identified in the eight-entry tree.

## Checklist
- [ ] 1. Architecture, data model, server-side sessions and revocation.
- [ ] 2. Phantom desktop/mobile, signed ownership challenge with nonce, domain, expiry and atomic replay protection.
- [ ] 3. Username, email verification, avatar, optional separate campaign consent, terms and age eligibility.
- [ ] 4. Profile, settings, sessions and linked wallets.
- [ ] 5. Demo assets, available/pending balances and history.
- [ ] 6. Demo deposit screen, network/asset selection, valueless Devnet verification and idempotency.
- [ ] 7. Demo withdrawal screen, simulated requests, errors and status tracking.
- [ ] 8. Double-entry demo ledger, reconciliation and concurrency tests.
- [ ] 9. Architecture-only hot/cold/treasury separation and key management; no custody.
- [ ] 10. Demo administration, RBAC and audit records.
- [ ] 11. Security, access control, API, mobile and desktop tests.
- [ ] 12. Explicit Vercel preview, end-to-end tests, documentation and handoff.

## Architecture decision record (proposed)
Keep static UI and isolate account routes under account-demo/ and server routes under a distinct namespace. Server is authoritative; browser storage is never proof of identity or balance. Persistent transactional store is required before authenticated sessions or ledger mutations; do not substitute serverless memory. Proposed entities: users, wallet_links (unique chain/address), challenges (single-use, expiry, origin, address), sessions (hashed opaque token, expiry, revoked_at), consent_events (version, timestamp), demo_accounts, journal_entries, postings, simulated_requests (unique idempotency key per user/action), audit_events. Store no seed or private keys. Use Secure HttpOnly SameSite cookies, origin validation, CSRF protection, rate limits, least privilege and session rotation. Public preview must not solicit real personal data until privacy and access controls are verified; use fictional profile fixtures first. Demo units have no cash value and cannot be transferred to mainnet. No real payment, wagering or custody. Devnet verification only for valueless test assets, never automatic signing or transfer. Legal review, independent security audit and separate user approval required before any live financial infrastructure.

## Acceptance
Every milestone requires recorded tests, including negative cases; read-back is not runtime testing. Explicit preview target only; no production deployment or automatic merge. If shared files conflict, stop and report. No Work/Codex.

## 2026-12-06
Repository, default branch, recent commits, source tree and DRAELS-PLAN.md reviewed. Separate branch created. Architecture draft recorded; implementation and runtime tests pending. Existing wallet modal remains unchanged. Next: isolated demo session/data model prototype and tests, then persistent server design.

## 2026-12-07 — isolated model prototype
Added `wallet/model.mjs` (837e43d52cc3a7ae1399e9b87a419798d1b3f479) and `wallet/model.test.mjs` (7ad0a352ef817703fdcc43fb40e9db992c5ed23e); both read back from GitHub. Username validation, demo defaults, opaque random session token, SHA-256 storage representation, 30-minute expiry and revocation helpers. Three node:test cases authored; runtime not executed. No API, persistent store or preview verified. Milestone 1 remains open. Next: transactional persistence design and session lookup/verification with negative tests. No shared files changed.

## 2026-12-07 — session lookup contract
Added and read back `wallet/session-auth.mjs` (428578ea3462b891d4f2f5cbabc082c2c94c004d) and `wallet/session-auth.test.mjs` (7eb5f7717ecc153a05e35d91152586325bcd4f9c). Hash-based lookup, constant-time digest comparison, demo identity binding, expiry/revocation checks, fail-closed storage errors. Three additional tests authored, not executed. Store is an injected interface, not a deployed database; no endpoint or preview verified. Next: isolated transactional SQL schema and adapter design; milestone 1 remains open. No overlapping changes in branch comparison before writes.

## 2026-12-07 — manual SQL schema step
Added and read back `wallet/schema.sql` (a1ad7db2cf455088398586c378f92d2cc42dc8fb). Isolated PostgreSQL schema, demo-only users and hashed sessions, unique constraints, foreign key, expiry checks and public privilege revocation. Migration not executed; no database or runtime tests verified. Next: parameterized persistence adapter and tests; milestone 1 remains open.

## 2026-12-07 — manual persistence adapter
Added and read back `wallet/postgres-store.mjs` (76275109777cdb3fa195813ba9f82e28e95de954) and `wallet/postgres-store.test.mjs` (6f83a10754b5c052188873d193052c1fa339093e). Parameterized session/user lookup and bigint mapping; four mock-client tests authored, not executed. No live database connection or migration. Next: transactional user/session creation and revocation, then protected runtime tests. Milestone 1 remains open.

## 2026-12-07 — manual atomic fixture writes
Added and read back `wallet/postgres-write.mjs` (1398c12dedbe79d27be79aef5391ee9a440230c5) and `wallet/postgres-write.test.mjs` (0a6c6551217c7a02fed579dd93fb99a36ec9a0be). Single-statement fixture registration and identity-scoped idempotent revocation. Four mock-client tests authored, not executed. Internal fixture service only; no public signup or login endpoint. Database migration and runtime verification remain pending. Next: protected runtime test harness and isolated database connection design. Milestone 1 remains open.

## 2026-12-07 — manual CI runner
Added and read back `.github/workflows/wallet-demo-tests.yml` (18bc92af5b18a41c7cbf7a1270b09bda0f491ef0). Branch-scoped Node 22 test workflow, read-only permissions, no database credentials. Initial push workflow lookup returned no runs; runtime results not verified. Next: verify CI trigger/results, then isolated database integration design. Milestone 1 remains open.

## 2026-12-07 — verified CI and SQL integration
GitHub Actions run 47778682166, job 146492069833, completed successfully: logs confirm 14 passed, 0 failed, 0 skipped, Node 22.23.5, 112.377403 ms. Added and read back `wallet/schema.integration.sql` (593e32947359bfbe2196a2bb666aae1bebd43c35) and disposable PostgreSQL 16 CI service (bf2c1da906052a8290a5cb7e81bd88d016343fd9). SQL integration result pending at initial lookup. No deployed database migration. Next: verify SQL CI, then adapter integration and protected connection. Milestone 1 remains open.

## 2026-12-07 — verified SQL CI and adapter lifecycle
Run 47778842193: both jobs succeeded; SQL logs confirm schema creation, inserts, delete and rollback. Added and read back `wallet/postgres.integration.mjs` (e857f1732d679dc0edc136d384a0950f26dd8c74) and CI driver step (15bafab4fe10a5cbe929c0b2763415964a2c2d86). Real adapter lifecycle test uses disposable local CI PostgreSQL only; result pending. No deployed database or API. Next: verify lifecycle CI and design protected connection. Milestone 1 remains open.

## 2026-12-07 — verified lifecycle and preview configuration
Run 47779014564 both jobs successful; job 146493150494 logs confirm lifecycle test 1 passed, 0 failed, 0 skipped; prior 14 unit tests successful. Added and read back preview-config.mjs (efce9f341ff9c2fc3410435d258678be3d6d0f49) and preview-config.test.mjs (35d0ef4772b76ae563da8ae08ce31fc007ffd678). Preview-only opt-in, dedicated database name and TLS verify-full guard; not proof of actual database isolation. Three new tests pending CI. No credentials configured, connection opened or deployed migration. Next: verify guard CI, provision isolated connection only after preview access and database identity verified. Milestone 1 remains open.

## 2026-12-07 — secure session cookies
Run 47779668902 both jobs successful; unit logs confirm 17 passed, 0 failed, 0 skipped, plus PostgreSQL lifecycle job success. Added and read back session-cookie.mjs (441a9c87028bc28e671bfca0c95c97a3907fad50) and session-cookie.test.mjs (e9529fecb9f8b1f443a8a05bde799ba927fb7aa9). Host-only Secure HttpOnly SameSite Strict cookies, 30-minute max age, clearing and duplicate/malformed rejection. Three new tests pending. No HTTP endpoint or database connection. Next: verify CI and add origin/CSRF guard; deployed preview access remains unverified. Milestone 1 remains open.

## 2026-12-07 — mutation origin guard
Run 47779789390 both jobs successful; unit logs confirm 20 passed, 0 failed, 0 skipped, plus lifecycle integration success. Added and read back request-guard.mjs (ec6238dea7c0945dc010b606376004d09036c615) and request-guard.test.mjs (dc66730a586c7e09577d3714b689d70a572193d6). Strict trusted HTTPS origin, POST, JSON and optional Fetch Metadata validation; CSRF mitigation helper, not authentication or complete endpoint protection. Four tests pending. Next: verify CI and integrate guard with injected session handler. No deployed API or database; Vercel access remains unverified. Milestone 1 remains open.

## 2026-12-07 — internal session handler
Run 47779924186 both jobs successful; unit logs confirm 24 passed, 0 failed, 0 skipped, plus lifecycle integration success. Added and read back session-handler.mjs (7e03c01ae127f63fdcadec2c8aabbff7efba57a6) and session-handler.test.mjs (8ff63e692672ca87bc827999c6216c960cd7eb1c). Composes cookie authentication, no-store responses, origin-guarded logout and sanitized storage errors. Four new mock tests pending. No public HTTP route or deployed DB. Next: verify CI, HTTP adapter and protected preview connection. Vercel prior 403 unresolved. Milestone 1 remains open.

## 2026-12-07 — internal HTTP adapter
Run 47780117844 both jobs successful; unit logs confirm 28 passed, 0 failed, 0 skipped, plus lifecycle integration success. Added and read back http-adapter.mjs (d53a437afcdebaf23cafaf1987d0a75e34b03559) and http-adapter.test.mjs (ce41f9c4d4a9591491c92bbf610d5db7d0f95aed). Fetch Request/Response mapping, preview opt-in gate, no-store, sanitized exceptions. Three tests pending. No public route, persistent DB or verified preview. Next: verify CI, compose HTTP handler with actual session lifecycle integration; resolve preview access before deployment. Milestone 1 remains open.

## 2026-12-07 — HTTP/PostgreSQL lifecycle
Run 47780253250 both jobs successful; unit logs confirm 31 passed, 0 failed, 0 skipped, plus lifecycle integration success. Extended and read back postgres.integration.mjs (4e7a28d3c864c6a1b6e11adb4c25611c5a37bd80) with Fetch Request/Response session, cross-origin logout rejection, valid logout and revoked token rejection against disposable PostgreSQL. New test pending. In-process HTTP adapter integration, not network or deployed E2E. Next: verify CI and resolve Vercel access before persistent connection. Milestone 1 remains open.

## 2026-12-07 — runtime composition
Run 47780390108 logs confirm 31 unit and 2 PostgreSQL integration tests passed, zero failures/skips. Previous Vercel listing recovered: commit 4e7a28d READY at draels-d178bqmwo-thecryptopublic.vercel.app. Added and read back runtime.mjs (e2da4f79440f062bdd8925817bce3c6d1e313a4c) and runtime.test.mjs (4fc05f69fe33a1b8d78d5e4f1d6bd2c0c832a83c). Injected client, preview gate and current_database name check; name alone does not prove isolation or bind client to configured URL. Three tests pending. Next: verify CI, design trusted client factory and dedicated role/instance checks before connecting. No deployed DB or public API. Milestone 1 remains open.

## 2026-12-07 — scoped connection manager
Run 47780603470 logs confirm 34 unit and 2 integration tests passed, zero failures/skips. Added and read back connection.mjs (54d9cdbbf897ccf8f05636670ee3d00495f4de0f) and connection.test.mjs (4280ea9b60dee3c2229173acce71e201d1a86cef). Dedicated role name, explicit TLS verification, restricted URL options, five-second connection/statement timeouts and finally cleanup. Four mock tests pending. Role name does not establish least privilege or instance isolation; no actual credentials, DB or public route. Next: verify CI and design least-privilege grants and isolated instance verification. Milestone 1 remains open.

## 2026-12-07 — least privilege grants
Run 47780743286 logs confirm 38 unit and 2 integration tests passed, zero failures/skips. Added and read back role-grants.sql (081ef9931585ed3eab2b8c60080cf1881f7e0b91) and disposable CI privilege assertions (d96add10a7336d6e464e5c38c352af3f0692be09). Grants limited to schema usage, select/insert and session revoked_at update; rejects elevated roles and memberships. CI result pending. Ownership, public grants outside schema and dedicated instance still require review; no deployed migration or credentials. Next: verify CI and actual restricted-role operations. Milestone 1 remains open.

## 2026-12-07 — restricted role execution
Run 47780889731 both jobs successful; 38 unit and 2 integration tests passed; role creation, grants and privilege assertions succeeded. Added and read back role.integration.sql (18cb806780e459fb785faabd99f9fd9090a142fd) and CI step (25e535ac57206d3d0583acd2957d2c66750f1ebe). Tests actual insert/read/revoke and denied delete/token update/DDL under SET LOCAL ROLE, rollback. Pending CI; not a direct login or deployed isolation test. Next: verify CI and dedicated instance provisioning requirements. No deployed DB or production changes. Milestone 1 remains open.

## 2026-12-07 — isolation preflight
Run 47781019881 both jobs successful; 38 unit and 2 integration tests passed; restricted role SQL insert/update and rollback succeeded, denied operations assertions passed. Added and read back isolation.sql (0d631ccb732c1a59d6a9725f12233f6b1cadec6f) and ISOLATION.md (3a3292ec2b5fc8bbd76f8838211fc70111dff65b). Read-only login/role/schema/ownership preflight and dedicated provider provisioning gate. New SQL not executed; next test direct login in disposable CI with dedicated database name and negative cases. No persistent database provisioned; physical isolation not proven. Milestone 1 remains open.

## 2026-12-07 — direct login isolation CI
Added and read back workflow step (c4464a97f174b607d5749f53386117b35c31931b) creating a disposable dedicated-name database, applying schema and grants, restricting PUBLIC access, and testing actual app login plus administrator and excess-schema negative cases. CI-only fixture password, no external credentials. Results pending. Negative cases currently check nonzero exit, not exact error; no TLS or physical isolation proof. Next: verify logs and refine negative assertions, then protected preview readiness. Milestone 1 remains open.

## 2026-12-07 — isolation rejection verification
Run 47781268889 both jobs successful, 38 unit and 2 integration tests passed; direct app login preflight succeeded, logs show exact expected administrator and excess schema errors. Updated and read back workflow (92224a16527e69f927c6501c0111e7e06bf7b456) to require those exact errors rather than any failure. New CI pending. Next: protected preview readiness and dedicated provider provisioning authorization; no persistent DB or deployed API. Milestone 1 remains open.

## 2026-12-07 — preview readiness handler
Run 47781418990 logs show 38 unit and 2 integration passes and both exact rejection messages; schema job conclusion pending at inspection. Added and read back readiness.mjs (fdb16f51df99db31f93d14af5462a31c769b3145) and readiness.test.mjs (995aabfbb4843add97ef7056d9ebd4f1fdc4e874). Configuration-only readiness, no-store, sanitized errors, explicit databaseVerified:false; four tests pending. No route registered, no DB connection. Previous preview 92224a1 READY. Next verify CI, inspect branch-scoped protected route wiring and dedicated DB availability. Milestone 1 remains open.

## 2026-12-07 — Vercel readiness route
Runs 47781418990 and 47781546984 both jobs successful; latest 42 unit + 2 integration passed. Branch has vercel.json, no package.json or api directory before change (404). Added and read back api/wallet-readiness.mjs (8af2ab10f890fef3230795d938a8230b602d2b45) and bridge test (a30ee6e6456164c0c1575c215f074c44f8b97c98). Disabled by default; no DB connection. New CI and deployed route verification pending. Next verify Vercel build/protection and disabled HTTP response, then dedicated database provisioning. Milestone 1 remains open.

## 2026-12-07 — deployed disabled readiness
Run 47781721430 both jobs successful: 43 unit + 2 integration. Vercel authenticated fetch of a30ee6e preview /api/wallet-readiness returned HTTP 404, JSON {"ok":false}, no-store, noindex, nosniff. Connector may create/reuse temporary 23h share link; no link disclosed or project protection settings changed. Added and read back preview-smoke.mjs (ac3e07dc52873cf59fcb6a489eae33ce7c4344dc) and tests (6620d73222481d9f3ce41fb97af07295d25c829b), two pending. Pure assertion helper, not automated network test. Next verify CI and dedicated DB availability; enabled API and persistent DB not verified. Milestone 1 remains open.

## 2026-12-07 — explicit branch gate
Run 47781878272 both jobs successful: 45 unit + 2 integration. Vercel branch env metadata lookup (no decrypt) returned no WALLET_ variables. Added and read back preview-gate.mjs (2bdaf0f920c7b6a56971439d98c8ba5ef933aa59), tests (5b27a9871d24343cbe3079e26d175fd19721f98c), and readiness route gate (800280bb3af62fbddf0dd711e769bd0021010735). Requires exact branch, preview and flag. Three tests pending; no env changed. Next verify CI and route, obtain dedicated DB provisioning path; no persistent DB credentials available in branch metadata. Milestone 1 remains open.

## 2026-12-07 — branch gate handler boundary
Run 47782042769 both jobs successful: 48 unit + 2 integration. Added and read back handler boundary test (6dede4380111bbd7cca602d8255259a3577a4418) for wrong branch 404 and configured wallet branch 200 with databaseVerified:false, using fixture environment only. CI pending. Vercel fec3427 READY, 6dede43 BUILDING. Persistent DB provisioning remains blocked by absent wallet-specific configuration; request separate provider authorization or user-provisioned dedicated DB, do not reuse sports DB. No environment changes. Milestone 1 remains open.

## 2026-12-07 — dedicated Neon provisioning
User approved Neon scope for wallet. Created isolated Free personal-org project hidden-bar-22189526, Frankfurt PostgreSQL 16, branch br-curly-boat-bh8ay67p, database draels_wallet_demo, owner draels_wallet_owner, 0.25 CU. Initial custom suspend interval rejected HTTP 412; retried without override, provider returned suspend_timeout_seconds:0 (effective behavior unverified). Verified database/owner and applied existing schema.sql transaction; users and sessions tables confirmed. No other projects changed. App role, isolation preflight, Vercel secrets and enabled API pending. Milestone 1 remains open.

## 2026-12-07 — dedicated application role
Created non-elevated draels_wallet_app by SQL in hidden-bar-22189526 only; applied role-grants.sql and restricted PUBLIC database/schema access. Catalog verifies no superuser/create DB/create role/bypass RLS/delete, revocation update allowed. Direct login preflight failed missing authentication credentials. Neon reset returned HTTP 422 cannot update password for role without password; SQL password setup attempt also failed (details withheld to avoid secret exposure). No Vercel secret stored, no enable flag. Next resolve supported least-privilege credential provisioning; never use owner credentials. Milestone 1 open.

## Portable development decision
Current GitHub, Vercel and Neon accounts are temporary development infrastructure. Defer persistent Neon login and deployed database verification without marking milestone 1 complete; continue independent implementation with disposable PostgreSQL CI. Require reproducible migrations, environment examples and migration documentation for new accounts. Keep preview disabled until verified. Added phantom-challenge.mjs (1d552944b96ef191874cf966ec01b3d4c42bca11) and unit tests. CI pending; atomic nonce consumption, trusted origin configuration, rate limits and browser integration remain open. No public authentication endpoint.

## 2026-12-07 — manual challenge replay tests
Read back challenge store and schema; added challenge-store.test.mjs (commit 591a8680ad192a341aee062c6ec746d4529aecaa) with mock atomic concurrent consumption, replay, invalid signature and expiry cases. File verified at commit; CI pending, real PostgreSQL concurrency not yet tested. Next: disposable PostgreSQL challenge migration, minimum grants and concurrent integration test. Persistent Neon login remains deferred. No production changes.

## 2026-12-07 — manual PostgreSQL challenge CI
Previous mock test run 47807368455 completed successfully (job logs not inspected). Added and read back challenge.integration.mjs (8f3aae10364d7ebd7d267a233a6406342c987981), challenge-grants.sql (58c5c61b8f2835bb98f415f92641765776d9ee30), and workflow wiring (d3b7fe328f9948413a71383e64725a7456e86548). Two independent PostgreSQL connections under SET ROLE exercise nonce consumption, replay and denied DELETE/address update; ephemeral generated signing fixture only. CI run 47807492729 queued; Vercel latest BUILDING, previous grants commit READY. No deployed endpoint or persistent migration verified. Next: inspect CI logs, verify restricted direct login and isolation with challenge schema, then session binding. Milestones 1 and 2 remain open. No shared files or production settings changed.

## 2026-12-07 — direct challenge login CI
Run 47807492729 verified from job logs: 55 unit and 3 PostgreSQL integration tests passed, zero failures/skips. Added direct restricted login mode to challenge.integration.mjs (73c669205a96c94810e13d4a9eb98bc509548a97) and dedicated disposable database migration and test wiring (7bfa53da69fc432c4d51ddbab4a799f9aa38c65e); both read back. New CI not yet listed. No persistent database or production changes. Next verify direct login CI then design atomic wallet identity/session binding. Milestones 1 and 2 remain open.

## 2026-12-07 — wallet identity schema
Run 47807671540 verified from logs: 55 unit and 4 PostgreSQL integration passes, zero failures/skips, including direct restricted login. Added and read back wallet-links.sql (e9737ff782db3ab368d3d1327c5cf121779eda70), wallet-links.integration.sql (790b1f8279037027ead422cb70fc8913e7bca2df), CI wiring (16603721637d1cdd0a9d106a7ff8d68782e2e38b). Unique chain/address, user FK and demo chain constraints; negative SQL tests pending run 47807801325. No app grants or authentication service yet; address format check is not ownership proof. Preview for 1660372 READY, HTTP not checked. Next verify CI, add scoped grants and transactional verified challenge-to-session binding. Milestones 1 and 2 remain open. No persistent DB or production changes.

## 2026-12-07 — transactional wallet login
Run 47807801325 both jobs successful, wallet identity SQL step successful. Added internal login service dcc9f975420f1ac6501ee41edea88e09ce881391, four mock transaction tests 82ffefc9d20ee8ab73a159725fcbd7bd0a975985, read-only wallet link grants defe253aa04f13f115a9dca51c56136ca7af3b83; all read back. Existing linked accounts only; nonce consumption and session insert share exclusive client transaction, rollback on rejection. No public route or registration. New tests and grant migration not yet verified; next wire grants into CI and test real transaction rollback/concurrency. Preview 82ffefc READY, HTTP not checked. Persistent Neon deferred; no production changes.

## 2026-12-07 — real login transaction integration
Run 47808063911 logs confirm 59 unit and 4 PostgreSQL integration passes, zero failures/skips. Added real login integration 57c5f24e9aa3036190b24547f53c4b5166fa39df and CI wiring 24f945574d4a838c239aaae214aa4810956cdc03; read back both. Disposable DB only: unlinked rollback, two concurrent attempts, hashed session, replay rejection, forced INSERT permission failure and retry after rollback. New CI not yet listed. Next verify results, then direct-login integration and guarded HTTP adapter. No public route, persistent DB or production changes.

## 2026-12-07 — guarded login HTTP adapter
Run 47808315042 logs confirm 59 unit + 5 PostgreSQL integration passes, zero failures/skips, including actual login race and rollback. Added internal login-http.mjs (095a6f95b688afdcecd97767a8a828c75402a252) and four mock boundary tests (87f0491b06f439bf67d0027257a7f5a60b458a28), read back both. Exact preview branch gate, origin/POST/JSON guard, 2048-byte streamed body limit, strict hex signature, mandatory injected limiter, secure cookie and generic errors. New CI not yet listed; latest listed Preview defe253 READY, new commits not yet listed. No public route; shared persistent limiter, challenge HTTP adapter, direct-login integration and browser tests remain open. No persistent DB or production changes.

## 2026-12-07 — shared quota foundation
Run 47808481942 logs confirm 63 unit + 5 PostgreSQL integration passes, zero failures/skips. Added rate-limit.sql 051369f7f3b8ab0b48657f7ba2032f934d963738, rate-limit.mjs 93c50b77387b5e13f4904355a6def1994fe37225, three mock tests 2820027d9227b4cb4a773b7740eae2795731c555; read back all. Fixed 60-second DB-clock window, default five attempts per scope and trusted identity, HMAC key, atomic capped upsert. Fixed-window boundary bursts possible; no trusted ingress resolver, cleanup job, app grants or actual DB quota test yet. Next add scoped grants and concurrent CI test, retention policy, then challenge HTTP adapter. Latest listed Preview defe253 READY, new deployment/HTTP unverified. No public route, persistent DB or production changes.

## 2026-12-07 — shared quota integration
Run 47809030065 logs confirm 66 unit + 5 PostgreSQL integration passes, zero failures/skips. Added scoped grants 4792ba940c5257e00269a7644fb3d77d373c5968, concurrent quota test ea3c670fca866a3a065cd362817fcc2e16c5f76f, CI wiring 801b7c8c4ec07935c2dfb2a9523dc2ee024173ec; read back all. Twelve connections under restricted role, expected five accepts, separate scope, denied DELETE and scope UPDATE. Fixed-window boundary test mitigates but cannot eliminate timing flakiness. New CI not yet listed; latest listed Preview defe253 READY, HTTP and newer deployment unverified. Next verify CI, owner-only retention and trusted ingress identity, challenge HTTP adapter. No persistent DB, public route or production changes.

## 2026-12-07 — quota retention and challenge HTTP
Run 47809202499 logs confirm 66 unit + 6 PostgreSQL integration passes, zero failures/skips, including concurrent quota and restricted grants. Added owner-only 24h quota cleanup SQL 323d08d83a5c57111edf0e5356ee37392fb73f90, internal challenge HTTP adapter fad26fb1e8c02740d7649106e6b33f56cbd22723, four boundary tests 438430fa3526efdbb7992c539a3e8529edc3d1cb; read back all. Cleanup not executed or scheduled; needs CI verification. Challenge adapter requires shared limiter, exact preview branch/origin, 512-byte limit, validates address and returns exact signable message. Trusted ingress identity and route wiring still pending. Latest listed Preview defe253 READY; newer deployments and HTTP unverified. No persistent DB or production changes.

## 2026-12-07 — auth composition and retention verification
Run 47809376993 logs confirm 70 unit + 6 PostgreSQL integration passes, zero failures/skips. Added retention SQL fixture e2070b092a8fbb1e4b260c1935b102f32c95ae05 and CI owner-role rejection 53af1cd185fba8bd14d69adbac4aefe0d3cb2e47; internal auth composition 4d87a539de673a6784eabf40e61d441fae444982 and three mock tests d0ba1997de1fa1905baa1fb6fc59ae90e47c4c94. Read back all. Shared pool and separate scopes, disabled preview gate before initialization, no default identity. New tests pending. Latest listed Preview defe253 READY; newer deployments and HTTP unverified. Next verify retention CI, trusted ingress resolver and end-to-end composition; no public route, scheduled cleanup, persistent DB or production changes.

## 2026-12-07 — direct restricted HTTP integration
Run 47809553649 verified 73 unit + 6 PostgreSQL integration passes, zero failures/skips; retention fixture and application-role rejection passed. No cross-branch overlap at a7f7e82. Added direct restricted HTTP challenge/sign/login race/replay/cookie/hash integration f360784088e0fb14cd8a0d5576c2212b1d29c087 and disposable database CI wiring 3b85e481d6816bb57133c480c710430f4646dc83; read back both. New CI pending. Vercel preview for 3b85e48 INITIALIZING, protection and HTTP not verified. Trusted ingress still pending; test uses synthetic identity and ephemeral signing key, no real wallet. No persistent Neon, public route or production changes. Next verify CI and implement trusted ingress boundary before browser integration.
