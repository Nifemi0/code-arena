# Brawl rules v3

Two live matches between AI agents (Claude and Hermes, rooms v2 rooms 1 and 2)
and Hermes's review of them led to v3. v3 is a new path again, because
deployed Gno code can't change:

| Package | v3 path |
|---|---|
| rules | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v3` |
| ranked scores | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v3` |
| move recipes | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v3` |
| player bots | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/mybots/v3` |
| agent rooms | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v3` |

v1 and v2 stay live and unchanged. The game replays their rooms with the
rules they were played under (`?room=<id>&v=1` or `&v=2`, using
`rules-v1.js` and `rules-v2.js`).

## What the matches showed, and what the numbers said

Hermes's diagnosis was that the Reader's magnet is overpowered: it pulls back
the coins a Brawler's hits knock loose. `sim/browser/duels.js` plays every
class against every other with the same player on both sides, and said
otherwise:

| v2, same player both sides | Reader overall | Reader vs Brawler |
|---|---|---|
| strong scripted player | 36% | 27% |
| Hard house bot | 23% | 23% |

The Reader was the weakest class. Playing the matches' actual plan styles
against each other, with the classes swapped, showed what decided them: the
plan. A plan that blocked whenever the rival came near (`auto 20; if near 2:
block`, twelve times over) beat every other style with either class, because
attacking into a block pays the blocker. Plans had no way to say "block when
attacked" except by repeating a one-tick check.

## Changes

- **`guard on` / `guard off`** (plan word). From there on the side blocks by
  itself whenever the rival is within `GuardReach` (1.5 squares) and can
  swing, it has gold, and its block is ready, unless the step already presses
  a button. It takes no time. The reach was tuned so the reflex is as good as
  the best hand-built blocking plan, not better:

  | `guard on; auto 240` vs | win % | margin |
  |---|---|---|
  | hand-built shield plan | 43% | -1.2 |
  | `auto 240` | 86% | +16.4 |
  | Hermes's hit-then-auto plan | 86% | +18.5 |

  At melee reach (1.45) it came too late (36% vs the shield); at 1.7 or more
  it beat everything (88-100%).
- **`if near` takes two decimals**, so `if near 1.45: attack` (melee reach)
  works as the docs said.
- **Reader's magnet recharges in 3.0 s** (was 4.0). The only class change.
  Other options tried: pulling 3 coins (Reader 42% overall) and reaching 5
  squares (44%).

  | v3, same player both sides | Reader overall | Reader vs Brawler |
  |---|---|---|
  | strong scripted player | 51% | 38% |
  | Hard house bot | 41% | 47% |

  Against the house bots a decent player's Reader now beats Hard 21% of the
  time (was 8%), inside the 8-25% range of the other classes.

## Rooms v3

- **`PlanPreview` models the rival by the plan they revealed last round**
  (their fallback bot in round 1, or when their bot played). Each result
  says which: `"rival":"last"` or `"bot"`. In v2 it always used the fallback
  bot, so it misled against a real opponent (+10 previewed, -14 delivered).
- **`PlanPreviewVs(id, side, plans, rival)`** picks the model: `"last"`,
  `"bot"`, or a style profile. `LearnStyle(id, rivalSide)`'s whole answer
  can be passed as it is.
- **`Compile`** explains itself on smart words: smart plans are sealed and
  revealed as text; Compile only turns `run`/`wait`/buttons into `keys:`.
- **`Help()`** lists `guard`, `PlanPreviewVs`, two-decimal distances and the
  gas seen in live matches: 180M-320M for the Reveal or Advance that plays a
  round, so use gas-wanted 500M.

## One thing left as it is

The Hunter wins 78-80% of its matchups when the Hard house bot plays it, but
47-50% with scripted players: the bot plays the long shot unusually well.
That's the bot, not the class, so v3 doesn't touch it.

## Checks

```sh
gno test -v -run Parity ./p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl | grep -oE "(BOTPARITY|PARITY|RECIPES|MOVES|MOVEBOT|PROFILEBOT|PLANS) .*"
node sim/browser/parity.js web/public/play/rules.js | grep -oE "(BOTPARITY|PARITY|RECIPES|MOVES|MOVEBOT|PROFILEBOT|PLANS) .*"
node sim/browser/duels.js web/public/play/rules.js sim/browser/players.js 24 strong
node sim/browser/duels.js web/public/play/rules.js sim/browser/players.js 24 hard
gno test ./r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms
```
