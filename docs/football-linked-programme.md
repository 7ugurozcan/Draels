# Linked football programme fixture

Regenerate with `node scripts/replay-linked-programme.js > sports-linked-programme-demo.json`.
The same provider-scoped demo fixture passes through scheduled programme,
live programme and confirmed results. Each card references an exact fixture
and phase frame for the existing detail preview. There is no name-based
matching. An independently scheduled Barcelona–Madrid remains in its own
fixture and retains its kickoff in every snapshot.

The projection uses the existing Istanbul calendar, fixture directory and
football result ledger. A synthetic full-time card uses confirmed regulation
score, not a UI or current-score fallback. Values are example data only.

Next: add an opt-in bülten selector loading these checkpoints, and use the
checked fixture/frame to open the existing detail dialog from the card.
This commit intentionally makes no change to the default app or Preview UI.
