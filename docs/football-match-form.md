# Football form and head-to-head contract

The form view reads exact team IDs in a single provider namespace, not fuzzy labels. Home and away form scorelines are oriented to the respective team. H2H wins, draws and losses reflect the current fixture's home team even when it played the historical match away. The caller can restrict to the exact competition and bound the result list. Only latest independently accepted regulation-time outcomes observed no later than the query/fixture cutoff are used. A cancelled fixture is excluded; a completed fixture whose result is withheld contributes to the unconfirmed count, not a fictitious loss, draw or win. Corrections/withdrawals remove or replace outdated form. If the current result revision is newer than the cutoff, this view conservatively withholds it; it does not reconstruct previous historical revisions unless supplied an as-of ledger.

This is provider-independent and offline, not a production stats feed or a new UI. The existing screen design, Vercel preview and original records are unchanged. Run `npm test`. Next: attach a synthetic form sample to the existing football match experience, then design table provenance rules without guessing tie-breakers.

## Opt-in match dialog
Open `/?sportsForm=1`, then Arsenal–Chelsea → Match details. The existing
dialog displays separate summaries plus H2H from Arsenal's perspective and
labels pending counts separately. This is a static, synthetic pre-match demo;
it hides the example score and momentum. No other match fetches the fixture,
and the default route and styles are unchanged. Statistics/timeline flags take
precedence when combined. Next: isolate and validate a synthetic standings
snapshot before wiring a competition-specific view.
