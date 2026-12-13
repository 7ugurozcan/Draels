# Football lineup data for match details

The replay accepts independent `homeLineup` and `awayLineup` snapshots on the same fixture ID as score and odds. No real provider or UI is connected. The original match Preview and Production are unchanged.

| State | Suggested display |
| --- | --- |
| pending | Kadro bekleniyor |
| projected | Tahmini kadro |
| confirmed | Açıklanan ilk 11 |
| stale_confirmed | Son açıklanan kadro; güncellik doğrulanmadı |
| stale_projected | Tahmini kadro güncel değil (oyuncuları gizle) |
| awaiting_context | Yeni maç saati için kadro bekleniyor |
| withdrawn | Kadro duyurusu geri çekildi |
| unavailable | Maç ertelendi veya iptal edildi |

A confirmed XI needs 11 distinct player IDs. Unknown formation, bench, shirt number, position and source publication time remain null. An empty bench requires an explicit source value; it does not mean a missing bench. Preserve provider ordering for lineup display, not as invented pitch coordinates. Provide explicit confirmation from the source; do not guess from kickoff or from having 11 names. After kickoff, a projected XI cannot become a starting XI without an explicit confirmed revision. Confirmed data only survives staleness with a label and never crosses a reschedule: the normalized fixture and lineup must have the same canonical kickoff. Keep `publishedAt`, `observedAt` and `receivedAt` separate.

Run `npm test`. Next: render the state in the existing Kadro tab on the preview-oriented branch after aligning its fixture IDs; use textContent or an equivalent renderer, and keep theme/markup unchanged.
