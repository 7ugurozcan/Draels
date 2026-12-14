# Offline football standings contract

Consume supplied table positions, match totals and points, without computing
league-specific tie-breaks or undoing points deductions. A table belongs to one
provider, competition, season and stage. An explicit partial table retains
original positions; a complete table must have a contiguous position sequence.
Tied positions are currently unsupported and rejected rather than reordered.
Validate duplicate teams, position collisions and wins/draws/losses totals.
Don't infer a complete table from the number of rows.

Each observation has an upstream revision and normalized observation time.
Conflicts at the same revision suppress the table until a newer valid revision.
Withdrawn, stale and not-yet-observed tables do not expose rows or silently
fall back to another season. The consumer must provide its freshness window.

Offline tests: `node --test tests/football-standings.test.js`.
Next: build a labeled synthetic table for the existing match-detail preview
and prove that an absent or stale table never renders demo ranks as live data.
No provider integration, publication rights or production change is implied.

## Match preview
Use `/?sportsStandings=1` and open Arsenal–Chelsea → Match details.
Add `&standingsState=expired` to see old positions withheld.
Regenerate the static fixture with `node scripts/replay-football-standings.js > sports-standings-demo.json`.
Both cases are synthetic, with no real source or fixture clock. HTML and
styles are unchanged. Next: consolidate synthetic match details behind
navigation in the existing preview without replacing the default design.
