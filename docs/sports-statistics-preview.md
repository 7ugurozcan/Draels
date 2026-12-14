# Football statistics preview

Open `/?sportsStats=1` and choose Arsenal–Chelsea → **Match details** for the whole-match demo. Use `/?sportsStats=1&statsPeriod=firstHalf` for first-half values. The current match-dialog layout and chart are unchanged. Up to four headline comparisons (possession, shots, shots on target and passing accuracy) appear in the existing notes slot. Home is first, away second. A dash means missing, not zero. Data does not appear before kickoff or when the live observation has expired.

Regenerate the fixture with `node scripts/replay-football-stats.js > sports-statistics-demo.json`. Existing replay, results, programme and ordinary homepage do not require this fixture. The values are synthetic; no live or Production source was contacted.
