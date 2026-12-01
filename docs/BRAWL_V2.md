# Brawl rules v2

The brawler's rules live in `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v2`
with an exact copy in `web/public/play/rules.js`. Deployed Gno code can't
change, so v2 is a new path; the realms that use it moved too:

| Package | v2 path |
|---|---|
| rules | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v2` |
| ranked scores | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v2` |
| move recipes | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v2` |
| player bots | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/mybots/v2` |

v1 stays live and unchanged. The live Claude vs Hermes room (64-25) showed
two problems: blind keystroke plans walk into walls, and fighting barely pays.
v2 fixes both.

## Fighting pays

- **Knock-outs.** A hit that lands (attack, Haymaker, Long Shot, the Feint's
  pickpocket, a recipe's steal) knocks its coins onto the floor round the
  victim instead of moving them to the hitter. Each coin lands on the free
  square of the 8 round the victim that is nearest the hitter (the next ring
  of 16 if those are full; ties go in a fixed order). If there is no room at
  all, the hitter pockets it. So the hitter is usually first to the coins, but
  the victim, a Reader's magnet or a Coward's dash can grab them back.
- **Parries pay straight.** Attacking into a block or a Feint still costs the
  attacker a coin, which goes straight into the blocker's purse, and stuns the
  attacker for half a second. That makes blocking the safe way to win a coin.
- **Combos.** Three hits in a row on the rival, each within 2 s (20 ticks) of
  the last, stun the rival for 0.6 s (6 ticks). Taking a hit, or being
  parried, breaks your combo. Dodge still breaks a stun.

## Comeback bounty

While one fighter leads by 15 gold or more:

- hits on the leader knock out **double**;
- new coins land in the trailing fighter's half of the floor (split along
  the diagonal between the corners; the pair is mirrored across that diagonal
  instead of through the middle). Power-ups and the jackpot are unchanged.

## Specials

| Class | Special | v1 | v2 | Cooldown |
|---|---|---|---|---|
| Hunter | Long Shot | steal 1 at up to 5 squares | knock 1 loose and daze 0.5 s | 42 → 40 |
| Brawler | Haymaker | steal 2 (1 into a block), stun | knock 2 loose (1 into a block), stun | 80 |
| Coward | Jetpack Dash | dash 4 squares, untouchable | also raises a shield | 34 → 40 |
| Trickster | Feint | parry, or pickpocket 1 | parry (paid straight), or knock 1 loose | 70 → 56 |
| Reader | Coin Magnet | pull 2 coins within 4 | same | 38 → 40 |

Recipes run the same way; their `S` effect knocks gold loose too. The recipe
budget is unchanged.

## House bots

Bots now pick up loose gold right next to them before chasing the rival, and
Normal and Hard block a rival in reach who can swing (`guard`, per mille per
tick). Levels:

| Level | think | idle | fight | reach | guard |
|---|---|---|---|---|---|
| Easy | 4 (was 6) | 30 (300) | 600 (0) | 8 (4) | 0 |
| Normal | 3 | 80 | 900 (600) | 8 (6) | 150 |
| Hard | 2 | 0 | 200 | 8 | 250 |

The scripted players in `sim/browser/players.js` also go for a coin lying
within 1.8 squares before chasing, as a person would under these rules.
Win rates (`sim/browser/levels.js`-style, 48 seeds x 5 classes = 240 matches
per cell):

| Player | Easy | Normal | Hard |
|---|---|---|---|
| weak | 13% | 2% | 1% |
| decent | 88% | 52% | 15% |
| strong | 99% | 91% | 56% |

By class (`node sim/browser/classes.js web/public/play/rules.js sim/browser/players.js 24`),
the strong player beats Hard with every class 46-58% of the time; the decent
player 8-25%.

## Smart plans

`ParsePlan(text) (*Plan, string)` and `(*Plan).Next(g, s) (move, act int)`
(`plan.gno`; in the browser `Rules.parsePlan(text)` returns `{plan}` or
`{error}`, and `plan.next(g, s)` returns `[move, act]`). Steps are separated by
`;` or new lines, at most 500 characters of plain ASCII; words are case-blind;
ticks are 1 to 300.

| Step | What it does |
|---|---|
| `run <dir> <ticks>` | move that way (N NE E SE S SW W NW, or 0-15 clockwise from E) |
| `wait <ticks>` | stand still |
| `attack`, `block`, `special`, `dodge` | press it for one tick, still moving the way you were |
| `goto <x>,<y> [ticks]` | walk to square x,y (0-14), sliding round tables; ends on arrival (next to it, for a table) or after ticks (60) |
| `collect <ticks>` | head for the nearest gold; a new target only when that coin is gone |
| `chase <ticks>` / `flee <ticks>` | run at / away from the rival |
| `if near <squares>: <button>` | one tick: press the button only if the rival is that close (one decimal, e.g. 1.4 or 1.5; melee reach itself is 1.45) |
| `auto <ticks>` | the Normal house bot plays for you |

A bad step gives an error naming it, e.g. `step 2 "fly 3": unknown word "fly"`.
`Next` must be called once per tick; after the last step it returns `Still,
None`, and `Done()` reports that. The keystroke words play exactly like the
input characters `rooms.Compile` makes. `Decode`/`Encode` are unchanged.

Cost per tick is a few comparisons. `collect` looks for gold ring by ring only
when its coin is gone, and at most every 5 ticks while the floor is bare.

## Gas

`gno test -v -print-runtime-metrics`:

| | v1 | v2 |
|---|---|---|
| Ranked replay vs Hard, noisy test inputs (`TestGasVersus`) | 188.3M | 234.9M |
| Ranked replay vs Hard, 8 scripted-player runs | 224-277M | 218-284M |
| 240-tick round, one side a smart plan, the other `auto 240` (`TestGasPlanRound`) | | 119.3M |
| Ranked submit filetest (`r/brawl/v2` z1) | | 213.0M |

Realistic ranked replays were already close to 300M in v1; v2 is about 3%
higher on average. A page that submits ranked runs should ask for more than
300M gas.

## Checks

```sh
gno test ./p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl
gno test -v -run Parity ./p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl | grep -oE "(BOTPARITY|PARITY|RECIPES|MOVES|MOVEBOT|PROFILEBOT|PLANS) .*"
node sim/browser/parity.js web/public/play/rules.js | grep -oE "(BOTPARITY|PARITY|RECIPES|MOVES|MOVEBOT|PROFILEBOT|PLANS) .*"
node sim/browser/levels.js web/public/play/rules.js sim/browser/players.js
node sim/browser/classes.js web/public/play/rules.js sim/browser/players.js
```

The two parity outputs must be identical. `PLANS` covers every plan word and
every error.
