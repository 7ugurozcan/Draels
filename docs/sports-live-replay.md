# Draels Sports: offline football feed replay

This is an in-memory, provider-neutral layer: no credentials, persistence, network, UI changes or transactions. Replay uses synthetic fixtures. Existing design and protected match Preview are unchanged.

- One `source:eventId` across programme, live and results; independent score, odds and statistics revisions, in one normalized server millisecond clock domain.
- Channel payloads are complete snapshots. An exact repeat never refreshes age; conflicts and regressions never overwrite prior state. Canonical payload ordering also makes stats/odds reordering harmless.
- `observedAt` is the adapter observation, and `receivedAt` is local processing time. Neither proves stadium-to-feed lag. Snapshots can be queried on a forward clock during a feed outage; no new event is needed to expire a stream.
- Price stream expiry is independent and the adapter must label each market's verified pre-match/live phase. On a newer score observation, hide still-open prices older than the score context; a fresh odds observation restores display. Suspended/closed market snapshots contain no prices. A stale score may be shown only as last known, not live. An unknown score stays null.
- The default windows are demonstration thresholds, not production/provider claims. Do not refresh them from cached polling or fabricate provider observations or revision ordering. A real adapter must prove ordering and source permissions before connecting a runtime.
- Run `npm test` or `node --test tests/sports-live-replay.test.js`. Next: connect this contract to a synthetic read-only match-detail replay using the current DOM without changing visual styling, then add explicitly unavailable versus unconfirmed lineups. Do not enable a third-party feed.

Run `node scripts/replay-football-match.js` for a deterministic JSON trace: prematch, kickoff awaiting live prices, live, goal with suspension, outage, reconnection and final. The transport must serialize input per replay instance.
