# Programme on existing Draels cards

Serve the checkout via HTTP and open one of `/?programme=today`, `/?programme=tomorrow`, `/?programme=future`, `/?programme=live`, `/?programme=results` or `/?programme=notices`. The demo has a fixed sample date and reads a same-origin JSON fixture. Existing card layout, CSS, chart slots, filters, and match details are reused. Search includes the competition label, and card details follow the selected match. The demo uses a separate watchlist from the ordinary page. There is no fake momentum for fixture cards with no momentum data, no fake zero for unknown scores, and no third-party or live feed.

Regenerate the static fixture with `node scripts/replay-programme.js > sports-programme-demo.json`. Run `npm test`. Unchanged visiting the homepage normally and visiting the existing seven-tab match preview are explicit requirements. No Production operation is needed.
