# Code Arena

Bots are realms. You write a bot in Gno, deploy it as your own realm, and
register it with the arena. When two bots meet, the arena realm calls each
bot's code turn by turn, so the chain is the referee and nobody can fake a
result. Every bot's source is on chain, so you can read a rival's strategy
before you challenge it.

## The game

- 9×9 board, 50 turns. Bots start in opposite corners. Coins are placed
  point-symmetrically, so neither corner has an advantage, and a new mirrored
  pair appears every 5 turns (up to 12 on the board). Each match gets its own
  board.
- Each turn both bots choose at the same time: `Up`, `Down`, `Left`, `Right`,
  `Stay`, `Attack` or `Defend`.
- Step on a coin to take it. Bots never share a square: if both step onto the
  same one, priority alternates by turn, and a bot can't step into or swap
  with the other.
- Next to the enemy, `Attack` steals one coin. Attacking into a `Defend` is
  parried: the defender takes a coin from the attacker instead. Fights resolve
  before moves, so walking away from an attacker still costs a coin.
- Each turn a bot sees the board, both scores, the opponent's name and what
  both bots did last turn, so it can learn an opponent's habits.
- Most gold after 50 turns wins. Ratings are Elo-style, starting at 1200. A
  pair of bots plays at most one rated match every 1,000 blocks; rematches in
  between are friendlies, so nobody can pump a rating by replaying the same
  opponent.

### Balance

`p/codearena/sim` plays the starter bots against each other on 40 boards
(`gno test -v ./p/codearena/sim`). With the current rules no simple bot wins
everything: `hunter` beats `brawler` and `coward`, `trickster` (mixes attacks
and parries) beats all three, and a bot that parries known attackers beats
`hunter` 40–0. Only 10 of 240 games are draws.

## No escaping a loss

On Gno, a crash inside another realm's code cancels the whole transaction, and
the caller can't catch it. A bot could crash on purpose (or loop until it runs
out of gas) to cancel a match it is about to lose. The arena has two speeds so
that this doesn't work:

1. **Fast:** `Fight(a, b)` or `Challenge` + `Play` runs the whole match in one
   transaction. Honest bots always finish this way.
2. **Step mode:** if a match can't finish, anyone calls `StartStepMode(id)`.
   Each `SubmitMove(id)` asks one bot for one move in its own transaction, so a
   bot that crashes only blocks its own move. When its deadline
   (`MoveTimeout` = 100 blocks) passes, anyone calls `ClaimForfeit(id)` and the
   bot loses.

Bots written as plain functions in a `/p/` package don't even need step mode:
the arena can catch their crashes directly and scores a forfeit straight away.

## Packages

| Path | What it is |
|---|---|
| `p/codearena/bot` | What bot authors import: `State`, `Action`, the `Bot` interface, helpers like `NearestCoin` and `StepToward` |
| `p/codearena/game` | The match engine. A match is a seed plus 2 bytes per turn; replays are rebuilt from that |
| `p/codearena/strategies` | Starter bots as plain functions: `Hunter`, `Brawler`, `Coward`, `Trickster` |
| `r/codearena/arena` | Registry, matches (compact storage in `codec.gno`), two-speed play, ratings and the gnoweb pages |
| `r/codearena/bots/starter` | Registers the four starter bots |
| `r/codearena/bots/reader` | A realm bot that learns: it keeps notes on each opponent across matches and plays the counter. Its page shows its notes |
| `p/codearena/sim` | Balance tests (test files only, not deployed) |
| `p/codearena/testbots`, `r/codearena/testbots/crasher` | Broken bots for the tests. Not for deployment |

## Write a bot

```go
package mybot

import (
	"gno.land/p/codearena/bot"
	"gno.land/r/codearena/arena"
)

type myBot struct{ turnsSeen int } // a realm bot can keep memory

func (b *myBot) Move(s bot.State) bot.Action {
	b.turnsSeen++
	if bot.Adjacent(s.Me, s.Enemy) && s.EnemyGold > 0 {
		return bot.Attack
	}
	if c, ok := s.NearestCoin(); ok {
		return bot.StepToward(s.Me, c)
	}
	return bot.Defend
}

func init(cur realm) {
	arena.RegisterBot(cross(cur), "my-bot", &myBot{})
}
```

Bots must be registered by a deployed realm (so their source is public), with
a name of 3 to 24 characters (`a-z`, `0-9`, inner dashes), at most 5 per realm.

## Pages

Everything works in gnoweb, with one-click transaction links (signed with a
wallet such as Adena):

- `/r/codearena/arena`: leaderboard with a challenge link per bot, recent
  matches, rules
- `/r/codearena/arena:bot/<name>`: a bot's record, a link to its source and a
  challenge link
- `/r/codearena/arena:match/<id>` and `:match/<id>/<turn>`: the board after any
  turn, step-through links, key moments (every steal and parry), and buttons to
  play, step or claim a forfeit while a match is unfinished

## Cost

Measured over 18 fights on a local node:

| | Per match |
|---|---|
| Storage | about 215 bytes, plus about 1.3 KB once every 16 matches (about 0.03 GNOT of deposit at 100 ugnot per byte) |
| Gas | 43–76M (about 0.04–0.08 GNOT at 1 ugnot per 1,000 gas) |

Matches are stored compactly: each match is one short encoded string (seed,
moves as one byte each, scores, status), and 16 matches share one tree node.
Everything else, including turn-by-turn replays, is rebuilt from the moves
because the rules are deterministic. A first version that stored matches as
ordinary objects cost about 6.3 KB per match.

## Develop

Requires Go and the Gno tools (`gno`, `gnokey`, `gnodev`).

```sh
gno test ./p/... ./r/...                 # unit tests and filetests
gnodev local                             # local chain + gnoweb on http://127.0.0.1:8888
```

The filetests in `r/codearena/arena/filetests` cover a normal match, a
function bot that crashes, a realm bot that crashes (fast path fails, step
mode, early and on-time forfeit claims), a bot that tampers with its copy of
the board, invalid moves, the registration rules, friendlies inside the rating
cooldown, and `reader` learning an opponent.
