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
