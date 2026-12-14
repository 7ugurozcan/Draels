# One clock for football match sections

`node scripts/replay-football-unified.js > sports-unified-demo.json` creates a
synthetic timeline from one fixture and one replay engine, not a splice of
snapshots from different matches. The sequence covers scheduled, kickoff,
in-play, a goal under VAR, reversal, market reopening, outage and recovery,
and full time. Form/H2H and league history remain separate pre-match snapshots.
There is no live source, wager or settlement operation.

Each frame includes the shared score, phase, minute and source health, plus
the applicable odds, both lineups, match events and period statistics.
At an outage, the last observed score stays present but marked stale; old
prices and expired event/statistic rows are withheld. At kickoff, projected
players and pre-match prices cannot pass as confirmed live data.


## Interactive preview

`/?sportsMatch=1&flow=unified` → Arsenal–Chelsea → Match details.
Use **Önceki aşama** and **Sonraki aşama** to choose a shared snapshot without
waiting for a timer. Switching sections keeps the phase and score. History
sections load their independent pre-match snapshots without restarting
the fixture. The old URLs remain supported. No changes to default design.

### Direct links
Add `&start=pre` to open the scheduled view with Özet selected, or
`&start=live` for the in-play view with Olaylar selected. Both links use
the same synthetic fixture at different phases. Optional `&tab=lineup`
(or any known section ID) selects another initial section. Invalid start
values do not open anything. Opening from a card still starts at the
default pre-match view; the direct entries do not change the homepage.

### A separate scheduled fixture
`&fixture=clasico&start=pre` opens Barcelona–Madrid, not another frame of
Arsenal–Chelsea. It uses its own canonical key, kickoff in Istanbul time,
two scheduled frames and separate player lists. No score, match events,
in-play stats, standings or form from Arsenal–Chelsea are borrowed. Missing
archive data is shown explicitly. Standard and legacy views remain intact.
Regenerate with `node scripts/replay-football-prematch.js > sports-prematch-demo.json`.

The scheduled preview now has its own form, head-to-head and league table
in `sports-prematch-history-demo.json`. Regenerate with
`node scripts/replay-football-prematch-history.js`. The table and form use the
same four illustrative completed matches; the upcoming derby does not count.
Use `&tab=standings&standingsState=expired` to test suppression of an old table.
The London archive remains separate and mismatched fixture/team IDs are rejected.
