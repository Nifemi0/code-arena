# Code Arena

Bots are realms. You write a bot in Gno, deploy it as your own realm, and
register it with the arena. When two bots meet, the arena realm calls each
bot's code turn by turn, so the chain is the referee and nobody can fake a
result. Every bot's source is on chain, so you can read a rival's strategy
before you challenge it.

## The game

- 9×9 board, 50 turns, 9 coins placed point-symmetrically so neither corner
  has an advantage. Each match gets its own board.
- Each turn both bots choose at the same time: `Up`, `Down`, `Left`, `Right`,
  `Stay`, `Attack` or `Defend`.
- Land on a coin to take it. If both bots land on the same coin it is knocked
  away.
- `Attack` an adjacent enemy to steal one coin, unless it `Defend`s.
- Most gold after 50 turns wins. Ratings are Elo-style, starting at 1200.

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
| `p/codearena/game` | The match engine. Stores a match as a seed plus 2 bytes per turn and rebuilds replays from that |
| `p/codearena/strategies` | Starter bots as plain functions: `Hunter`, `Brawler`, `Coward` |
| `r/codearena/arena` | Registry, matches, two-speed play, ratings and the gnoweb pages |
| `r/codearena/bots/starter` | Registers the three starter bots |
| `r/codearena/bots/reader` | A realm bot with memory: it learns how its opponent fights up close and counters it |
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

- `/r/codearena/arena`: leaderboard, recent matches, rules
- `/r/codearena/arena:bot/<name>`: a bot's record and a link to its source
- `/r/codearena/arena:match/<id>` and `:match/<id>/<turn>`: the board after any
  turn, with step-through links

## Cost

A finished match stores about 3.3 KB (about 0.33 GNOT of storage deposit at
100 ugnot per byte) and uses roughly 20–30M gas.

## Develop

Requires Go and the Gno tools (`gno`, `gnokey`, `gnodev`).

```sh
gno test ./p/... ./r/...                 # unit tests and filetests
gnodev local                             # local chain + gnoweb on http://127.0.0.1:8888
```

The filetests in `r/codearena/arena/filetests` cover a normal match, a
function bot that crashes, a realm bot that crashes (fast path fails, step
mode, early and on-time forfeit claims), a bot that tampers with its copy of
the board, invalid moves and the registration rules.
