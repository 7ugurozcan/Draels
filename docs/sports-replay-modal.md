# Opt-in football replay in the existing match dialog

Serve the development checkout over HTTP (for example `python3 -m http.server 4173` for local use). Open `/?sportsReplay=1` and select **Match details** on Arsenal–Chelsea. The existing match dialog plays synthetic frames from the programme through kickoff, goal, market suspension, interruption, recovery and full time. The app reads a same-origin static JSON fixture only for this match and opt-in flag. No third-party feed, account, API subscription or transactions are involved.

Regenerate the fixture after changing the trace: `node scripts/replay-football-match.js > sports-replay-demo.json`. The offline test verifies the checked-in artifact matches the backend replay and exercises the actual app script against the existing dialog DOM contract. HTML, CSS, cards, other match dialogs and the default experience are unchanged. This does not connect the separate seven-tab preview branch to the replay or verify any live provider.
