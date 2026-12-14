# Football results in the programme preview

Open `/?programme=results` on the development Preview. Four synthetic result cards distinguish a final 90-minute score, a correction, a provisional result and a withdrawal. Atlas FC–Union Town uses 1–1 in regulation even though the cup worked example has 2–2 after extra time and a 5–4 shootout. The provisional and withdrawn cards intentionally hide their old/raw scores. Opening the corrected card shows two goals for regulation, not four. The layout and original pages are unchanged.

This is an offline replay viewing exercise; it does not establish a real results source or handle settlement. Regenerate `sports-programme-demo.json` via `node scripts/replay-programme.js`. Run `npm test`. Next: add a read-only lifecycle stream contract with per-lane cause/receipt telemetry and keep any real source integration gated on verified rights.
