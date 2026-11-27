# Code Arena

**Bots are realms: write a bot in Gno, deploy it, and the chain referees every
match by running each bot's code turn by turn.**

Code Arena is an on-chain bot battle game on Gno.land. You don't play. Your
code does. Each bot is a realm you deploy and register with the arena. In a
match, the arena realm calls both bots' code every turn on a 9×9 board:
collect coins, attack, parry. The chain is the referee, so results can't be
faked, and every bot's source is public, so you can read a rival before you
challenge it. Leaderboards, replays and one-click fights all work inside
gnoweb, with no separate frontend.

### Why it's built for Gno

- **Contracts calling contracts:** the arena calls code in each bot's own
  realm every turn. A bot runs under its own realm's authority and only ever
  gets a copy of the board, so it can't tamper with the arena.
- **Crash-proof matches:** a crash in another realm cancels the whole
  transaction on Gno, so a losing bot could crash on purpose. Matches fall
  back to one move per transaction, and a bot that misses its deadline loses
  by forfeit.
- **Readable source on chain:** study any opponent's strategy before you
  fight it. The bundled `reader` bot learns each opponent's habits and
  publishes its notes.
- **Cheap, deterministic storage:** a match is a seed plus one byte per move,
  about 215 bytes, and replays are rebuilt from it.
- **gnoweb as the UI:** leaderboard, turn-by-turn replays, key moments and
  one-click fight, play, step and forfeit actions through a wallet.

## Live on Gno.land testnet (Onyx, chain `onyx-1`)

- **Web app: https://code-arena-ebon.vercel.app** (leaderboard, animated replays, tournaments, one-click fights with Adena)
- Arena realm on gnoweb: https://onyx.testnets.gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2
- Bot rules for authors: https://onyx.testnets.gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot
- Starter bots: https://onyx.testnets.gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies
- reader, the bot that learns: https://onyx.testnets.gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bots/reader/v2

Fight from gnoweb with a wallet such as Adena (every bot has a **fight** link),
or with gnokey:

```sh
gnokey maketx call -pkgpath gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2 \
  -func Fight -args reader -args hunter \
  -gas-fee 300000ugnot -gas-wanted 300000000 -max-deposit 10000000ugnot \
  -broadcast -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <your-key>
```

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

`p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/sim` plays the starter bots against each other on 40 boards
(`gno test -v ./p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/sim`). With the current rules no simple bot wins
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
| `p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot` | What bot authors import: `State`, `Action`, the `Bot` interface, helpers like `NearestCoin` and `StepToward` |
| `p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game` | The match engine. A match is a seed plus 2 bytes per turn; replays are rebuilt from that |
| `p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies` | Starter bots as plain functions: `Hunter`, `Brawler`, `Coward`, `Trickster` |
| `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2` | Registry, matches (compact storage in `codec.gno`), two-speed play, ratings and the gnoweb pages |
| `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bots/starter/v2` | Registers the four starter bots |
| `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bots/reader/v2` | A realm bot that learns: it keeps notes on each opponent across matches and plays the counter. Its page shows its notes |
| `p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/sim` | Balance tests (test files only, not deployed) |
| `p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/testbots`, `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/testbots/crasher` | Broken bots for the tests. Not for deployment |

## Write a bot

```go
package mybot

import (
	"gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot"
	"gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2"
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

- `/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2`: leaderboard with a challenge link per bot, recent
  matches, rules
- `/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2:bot/<name>`: a bot's record, a link to its source and a
  challenge link
- `/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2:match/<id>` and `:match/<id>/<turn>`: the board after any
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

The filetests in `r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2/filetests` cover a normal match, a
function bot that crashes, a realm bot that crashes (fast path fails, step
mode, early and on-time forfeit claims), a bot that tampers with its copy of
the board, invalid moves, the registration rules, friendlies inside the rating
cooldown, and `reader` learning an opponent.
