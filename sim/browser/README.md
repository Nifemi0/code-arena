# Browser rules checks

`web/public/play/rules.js` is a copy of `p/<ns>/brawl` in JavaScript, so a match
played in the browser gives the same score when the chain replays it.

- `parity.js` prints a fingerprint of 30 matches and 18 bot matches. It must match
  the `PARITY` and `BOTPARITY` lines from `gno test -v -run Parity ./p/<ns>/brawl`:

      node sim/browser/parity.js web/public/play/rules.js

- `levels.js` plays scripted players (from `players.js`) against the Easy, Normal
  and Hard house bots and prints win rates:

      node sim/browser/levels.js web/public/play/rules.js sim/browser/players.js

- `parity.js` also prints `RECIPES`, `MOVES` and `MOVEBOT` for move recipes:
  the same recipes accepted and costed, and matches with recipes played the same.
- `recipes.js` checks the move-recipe budget: scripted players fight the Hard
  bot with each built-in special and with random recipes at their cheapest
  cooldown, and it counts recipes that clearly beat the best built-in (see
  `docs/MOVES.md`):

      node sim/browser/recipes.js web/public/play/rules.js 500
- `parity.js` also prints `PLANS` for smart plans (`plan.gno`): every plan
  word and error, and 16 rounds driven by plans.
- `classes.js` plays the scripted players with each class against the three
  house bots (see `docs/BRAWL_V2.md`):

      node sim/browser/classes.js web/public/play/rules.js sim/browser/players.js [seeds]
