# Sports fixture replay

This is the offline, in-memory fixture lifecycle contract. It is not an HTTP route, a database, a live feed, or a permanent catalogue. No production or card rendering is changed.

- An adapter must reconcile pre-match, live and results onto the same provider namespace and event ID before ingestion. Different providers are not automatically merged.
- Each row is a full snapshot with an exact monotonic per-event revision. Missing scores are unknown, not zero. Do not synthesize a revision by client receipt order. If the provider does not expose ordering, start with a documented authoritative snapshot reconciliation design.
- Exact repeats and older rows are ignored. Conflicting payloads with the same revision are reported, not overwritten. Higher revisions can represent confirmed corrections.
- Test run: npm test. Next: replay multiple games including delayed, cancelled and disconnected events, then add a separate tested score/odds freshness boundary. Keep the visual template unchanged; no real provider access until authorized and measured.