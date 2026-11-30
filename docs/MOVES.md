# Move recipes

A move recipe is a special move written as data. Anyone can design one and
publish it on chain; a fighter that equips it uses it in place of its class
special. The chain (`p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v2`, `recipe.gno`) and the browser
(`web/public/play/rules.js`) run it with the same whole-number rules, so a
match with a recipe replays to the same score on both.

## Format

```
name/cooldown/effects

Blink Thief/84/D82S11    dash 4 squares to the nearest gold, then steal 1 in melee
```

- **name**: 1 to 16 letters, digits, spaces, `-` or `'`, no space at either end.
- **cooldown**: in ticks (10 a second), 20 to 200, no leading zeros.
- **effects**: 1 to 3, three characters each (a letter and two digits), each
  letter at most once. They fire in order, the moment the move is used.

| Effect | Meaning | Digits |
|---|---|---|
| `Dxm` | dash x half-squares in mode m: 0 the way you steer (away from the rival if you stand still), 1 at the rival, 2 to the nearest gold, 3 away from the rival | x 1-8, m 0-3 |
| `Snr` | steal n gold from the rival within range r; a block saves one | n 1-3, r 1-5 |
| `Pnr` | pull up to n coins lying within r squares into your purse | n 1-3, r 1-5 |
| `H00` | put up a shield (like the power-up): it saves one gold from the next steal | |
| `Ttr` | stun the rival for t ticks within range r; a block stops it | t 1-9, r 1-5 |
| `It0` | untouchable for t ticks | t 1-9 |
| `Kpr` | knock the rival back with power p within range r | p 1-9, r 1-5 |

Ranges r are 1.45, 2.4, 3.3, 4.2 or 5 squares. Beyond melee (r > 1) a wall in
the way stops the effect, like the Hunter's beam. An untouchable rival shrugs
off steal, stun and knockback. A valid recipe has exactly one spelling, so
`ParseRecipe(s).String() == s`.

## Budget

The cooldown must be at least the recipe's cost in ticks:

| Effect | Cost | Examples |
|---|---|---|
| D | x(x+1)/2 | D82: 36 |
| S | n(n+1)/2 × (28 + 4r) | S11: 32, S15: 48, S21: 96, S31: 192 |
| P | n × (4r + 4) | P24: 40 (the Reader's magnet is 38) |
| H | 80 | |
| T | t × (2r + 4) | T41: 24 |
| I | 5t | I7: 35 |
| K | (p(r+1) + 2) / 3 | K91: 6 |

The recipe's cost is the sum of its effects' costs, plus half the cost of every
effect but the dearest one (moves that do several things at once are worth
more than their parts). It is never under 20. Copies of the built-in specials
cost at least the class's own cooldown: the Hunter beam `S15K25` costs 54 (the
Hunter's is 42), the Haymaker `S21K91T41` 141 (80), the Coward dash `D82I70`
88 (34) and the magnet `P24` 40 (38).

### How the numbers were picked

`node sim/browser/recipes.js web/public/play/rules.js 500` plays a decent and
a strong scripted player against the Hard bot (the ranked opponent), 48
matches per special, with each built-in special and with 500 recipes at their
cheapest cooldown. Only the special changes. Final run:

| | Win vs Hard | Gold margin |
|---|---|---|
| Brawler (best built-in) | 40% | -5.4 |
| Hunter | 31% | -10.2 |
| best recipes (`D31S23`, `H00I90K94`, `I30S25`, `S15`) | 38-40% | -8 to -12 |

No recipe beats the best built-in by more than 10 points or 3 gold. The first
prices made shields and untouchable far too cheap (`H00I80` won 92% against
Hard), which is why those two and steal cost what they do now.

Head-to-head matches between two scripted players were tried as well and
dropped: those players snowball, so one early steal decides the match and the
results were noise.

## On chain

- `brawl.ParseRecipe`, `MustRecipe`, `Recipe.Cost`, `Recipe.String`,
  `Recipe.Describe`; `Game.Equip(side, recipe)`.
- `PlayMoves`, `DuelMoves` and `VersusMove` are `Play`, `Duel` and `Versus`
  with recipes (`""` means the class special). With no recipe they play
  exactly as before: the `PARITY` and `BOTPARITY` fingerprints are unchanged.
- `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v2`: `Publish(recipe)` stores a valid recipe under
  the caller and returns its id (32 per author); `Check`, `Recipe`, `Author`,
  `Count`, `List(skip, n)`, `ByAuthor(addr)` and `MoveJSON(id)` read them; the
  page lists the newest moves, one move at `:move/<id>`, an author's at
  `:by/<address>`. Each move is one string, `author recipe`, and 16 moves share
  one tree node.

Ranked runs (the `brawl` realm's top 10) still use the class specials only; in
the browser a custom move makes the run practice.

## Cost

Measured with `gno test -v -print-runtime-metrics`:

| | Gas | Storage |
|---|---|---|
| First publish ever (creates the two trees) | 1.06M | +2,164 bytes |
| A later publish | about 0.55M | about 70 bytes; every 16th move opens a new bucket, about +2 KB |
| Refused recipe | 0.65M | none |
| Ranked replay vs Hard, class special (`Versus`) | 188.3M (v1; 234.9M in v2, see BRAWL_V2.md) | |
| Same replay with a recipe (`VersusMove`) | 188.6M | |
| Parsing a 3-effect recipe | under 1.5M (whole test) | |

## Checks

```sh
gno test -v -run Parity ./p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl   # PARITY, BOTPARITY, RECIPES, MOVES, MOVEBOT, PROFILEBOT, PLANS
node sim/browser/parity.js web/public/play/rules.js            # must print the same lines
```
