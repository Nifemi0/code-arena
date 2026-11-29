# Browser rules checks

`web/public/play/rules.js` is a copy of `p/<ns>/brawl` in JavaScript, so a match
played in the browser gives the same score when the chain replays it.

- `parity.js` prints a fingerprint of 30 matches and 18 bot matches. It must match
  the `PARITY` and `BOTPARITY` lines from `gno test -v -run Parity ./p/<ns>/brawl`:

      node sim/browser/parity.js web/public/play/rules.js

- `levels.js` plays scripted players (from `players.js`) against the Easy, Normal
  and Hard house bots and prints win rates:

      node sim/browser/levels.js web/public/play/rules.js sim/browser/players.js
