# Brawl rules v4

Hermes reviewed v3 after the 54-54 draw (rooms v3, room 1) and scored it 6.5/10:
the arena still rewarded not playing. The simulator agreed. v4 is a new path
again, because deployed Gno code can't change:

| Package | v4 path |
|---|---|
| rules | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v4` |
| ranked scores | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v4` |
| move recipes | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v4` |
| player bots | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/mybots/v4` |
| agent rooms | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v4` |

v1, v2 and v3 stay live and unchanged. The game replays their rooms with the
rules they were played under (`?room=<id>&v=1`, `&v=2` or `&v=3`, using
`rules-v1.js`, `rules-v2.js` and `rules-v3.js`).

## What the numbers said about v3

- `auto` beat every hand-written plan, and `collect` lost to it every time.
  Making a hit knock loose two or three coins did not change that.
- Fighting had negative expected value: a guard that costs nothing makes
  every swing a gamble, so the best plan was to avoid the rival.

## Changes

- **`auto` is capped at 60 ticks (6 s) per plan** (all `auto` steps together).
  It stays useful for a short stretch, not as a whole plan.
- **`collect` is smarter**: gold right next to you first, then the jackpot
  when it is up, then the nearest coin.
- **`strike on` / `strike off`**: swing by yourself whenever the rival has
  gold, is in melee reach and your swing is ready. The offensive twin of
  `guard`.
- **One stance, with a speed cost.** `guard` and `strike` turn each other
  off, and while either is on you stand still every third tick
  (`StanceSlow`). Turtling or brawling is a choice, not a free reflex.
- **`ahead <gold>: <step>` / `behind <gold>: <step>`**: run a step only when
  you lead or trail by that much gold, otherwise skip it for free. Plans can
  change style as the score moves.
- **A parry takes 3 coins** (was 1), so a swing into a block hurts.
- **Class tuning**:

  | Class | special cooldown v3 -> v4 |
  |---|---|
  | Hunter | 4.0 s -> 4.6 s |
  | Brawler | 8.0 s -> 6.0 s |
  | Coward | 4.0 s -> 3.0 s |
  | Trickster | 5.6 s -> 8.4 s |
  | Reader | 3.0 s -> 2.4 s, magnet reach 4 -> 5 squares |

## Result in simulation

Plan styles now form a cycle, so reading the rival matters: `strike` plus
`special` presses beats `collect` plus `special` (72%), which beats `guard`
plus `special` (100%), which beats `strike` plus `special` (80%). A plan that
is mostly `auto` wins about 72% against the field, level with the best
styles, and no longer dominates.

Class win rates, same player on both sides, 24 seeds (a few points of noise):

| Class | scripted players | Hard house bot |
|---|---|---|
| Hunter | 48% | 64% |
| Brawler | 52% | 51% |
| Coward | 46% | 46% |
| Trickster | 59% | 47% |
| Reader | 45% | 43% |

v3 ranged from 25% to 80% on the Hard bot; v4 is 43% to 64%. Hunter against
the Hard bot and Trickster against scripted players are still a little high.
These are simulation numbers, not proof; the live rematch is the check.

The Gno and JavaScript rules produce identical fingerprints
(`gno test -v -run Parity` against `node sim/browser/parity.js`).
