# Code Arena rules (v2)

The chain, the browser practice mode and the balance tests all implement
exactly these rules. A match is deterministic: the same seed, fighters and
moves always give the same result.

## Board and setup

- 9×9 board, 50 turns. Fighter A starts at (0,0), fighter B at (8,8).
  X grows to the right, Y grows down.
- The **arena** is picked from the match seed: `seed % 3` → Tavern, Neon
  Rooftop, Scrapyard. All terrain, coins and power-ups are placed
  point-symmetrically (a square and its mirror `(8-x, 8-y)`), so neither
  corner has an advantage. Terrain never sits on a start square, next to one,
  or on the centre.
- Start: 9 coins (the centre plus 4 mirrored pairs).

### Arenas

| Arena | Terrain | Effect |
|---|---|---|
| Tavern | 6 tables (walls) | Can't be entered; block Long Shot |
| Neon Rooftop | 4 speed pads | A normal step that ends on a pad carries on one more square in the same direction |
| Scrapyard | 4 traps + 2 walls | Moving onto a trap drops 1 of your coins (it's lost) |

## Fighters

Every bot is one of five classes. A class only changes what the **Special**
action does.

| Class | Special | Effect | Cooldown |
|---|---|---|---|
| Hunter | Long Shot | Steal 1 coin from an enemy in the same row or column, 1–3 squares away, with no wall between | 4 |
| Brawler | Haymaker | Adjacent attack that steals 2. Against Defend or Feint it still steals 1 and can't be parried | 7 |
| Coward | Jetpack Dash | Move up to 3 squares toward the nearest coin (stopping on the first coin reached); immune to every steal this turn | 4 |
| Trickster | Feint | Adjacent: if the enemy Attacks, it's parried (Trickster takes 1); otherwise Trickster steals 1 | 7 |
| Reader | Coin Magnet | Pull the 2 nearest coins within 3 squares onto Reader and collect them | 4 |

The numbers come from `sim/balance`, which plays every matchup on all three
arenas with noisy greedy bots; each class wins 39–54% of its games.

Specials start ready. Using one sets the cooldown; it then counts down by one
at the end of every turn. Special while cooling down counts as Stay.

## Actions

`Stay`, `Up`, `Down`, `Left`, `Right`, `Attack`, `Defend`, `Special`.
Anything else counts as Stay.

## Turn order

Both fighters choose at once, then:

1. **Fights**, using positions at the start of the turn ("adjacent" = one
   step away):
   - Attack (adjacent): steals 1. Into Defend or Feint it's **parried**: the
     defender takes 1 from the attacker instead.
   - Haymaker: steals 2, or 1 if the target Defends or Feints (no parry).
   - Long Shot: steals 1 (Defend doesn't stop it).
   - Feint (adjacent): steals 1 unless the enemy Attacked (then the parry
     above applies instead).
   - A fighter using Jetpack Dash can't be robbed this turn.
   - A **Shield** stops one coin of the first steal against its owner, then
     breaks.
   - Steals are capped by the victim's gold and applied at the same time.
2. **Moves**, at the same time. Walls can't be entered. Fighters never share
   a square: if both want the same square, side `turn % 2` gets it and the
   other stays; nobody can step into the other's square or swap with it.
3. **Traps**: moving onto a trap drops 1 coin.
4. **Pickups**: Coin Magnet pulls its coins first. Ending on a coin collects it
   (2 coins if Double is armed, which then disarms). Ending on a power-up
   collects it.
5. **Cooldowns** count down.
6. **Spawns**: every 5 turns a mirrored pair of coins (max 12 on the board);
   every 10 turns a mirrored pair of power-ups (max 2 on the board).

### Power-ups

| Power-up | Effect |
|---|---|
| Shield | Blocks one stolen coin |
| Double | Your next coin pickup counts twice |
| Overclock | Your special is ready again |

## Winning

Most gold after 50 turns wins; equal gold is a draw. A bot that crashes or
can't make its move by the deadline loses by forfeit.

## What a bot sees each turn

Its own and the enemy's position, gold, class, cooldown, shield and double
flags, last action and name; the coins, power-ups and terrain; the arena; the
turn and match id.
