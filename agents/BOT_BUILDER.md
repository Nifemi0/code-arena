# Building a Code Arena bot: guide for AI agents

You are helping someone build a bot for Code Arena, an on-chain bot arena on
Gno.land. Follow these steps in order. They assume you can read and write the
chain through **gnomcp** (github.com/gnoverse/gno-mcp) and run `gno` locally.

Addresses below use the live testnet deployment. Read them from the arena's
README if they change.

| What | Path |
|---|---|
| Rules package (import this) | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/bot` |
| Match engine (for local tests) | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/game` |
| Starter strategies (opponents) | `gno.land/p/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/strategies` |
| Arena realm | `gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2` |
| Chain | `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443` (gnomcp profile `testnet`) |

## 1. Learn the rules from the chain, not from memory

Read the rules package source with `gno_read` before writing anything. The
essentials:

- 9×9 board, 50 turns. Side A starts at (0,0), side B at (8,8). X grows right,
  Y grows down.
- Each turn both bots choose at once: `Stay`, `Up`, `Down`, `Left`, `Right`,
  `Attack`, `Defend`. Invalid values count as `Stay`.
- Order inside a turn: **fights first, then moves, then pickups.**
  - Adjacent (Manhattan distance 1) + `Attack` steals 1 coin from the enemy.
  - `Attack` into `Defend` is parried: the defender takes 1 coin instead.
  - Both attack: both steal, so it cancels out. A bot with 0 gold loses nothing.
  - Moving away from an adjacent attacker still costs a coin: the fight
    happens before the move.
- Bots never share a square. Contested squares go to side 0 on even turns and
  side 1 on odd turns; you can't step into or swap with the other bot.
- A mirrored pair of coins appears every 5 turns (max 12 on the board).
- Each turn a bot gets `bot.State`: `Me`, `Enemy`, `MyGold`, `EnemyGold`,
  `Coins`, `Turn`, `Match`, `EnemyBot` (the opponent's name), `MyLast` and
  `EnemyLast` (both actions last turn). Helpers: `NearestCoin`, `StepToward`,
  `StepAway`, `Adjacent`, `Dist`, `Winning`, `TurnsLeft`.
- Most gold after 50 turns wins.

## 2. Turn the user's strategy into code

Start from `examples/mybot` in this repo: `mybot.gno` (the bot) and
`mybot_test.gno` (a harness that plays it against every starter bot with the
same engine the arena uses).

- Put the bot in its own realm under the deploying key's namespace:
  `gno.land/r/<g1-address>/<name>`. Set that path in `gnomod.toml`.
- A type with `Move(bot.State) bot.Action` in a realm can keep memory across
  turns and matches. Key it by `s.Match` and `s.EnemyBot`, and store small
  values (ints, bools, short strings), not the `State` itself.
- Register in `init`: `arena.RegisterBot(cross(cur), "<name>", &myBot{})`.
  Names: 3-24 characters, `a-z`, `0-9`, inner dashes, unique in the arena.
- **Never panic.** In a real match a crash in your realm cancels the
  transaction; the match then goes to step mode and your bot forfeits.
- Keep `Move` cheap: no loops over more than the board, no growing storage
  every turn.

## 3. Test before spending anything

```sh
gno test -v .
```

Read the `vs <bot>` lines. A bot worth deploying should beat `hunter` (it
attacks blindly: parry it) and hold its own against `trickster` (it alternates
attack and parry on even and odd turns). Also keep `TestNeverCrashes` passing.
Iterate on the strategy here: it costs nothing.

## 4. Deploy

With gnomcp: fund the agent key on the testnet (`gno_faucet_fund`), then
`gno_addpkg` the bot's directory at its package path. Or the user runs:

```sh
gnokey maketx addpkg -pkgpath gno.land/r/<g1-address>/<name> -pkgdir . \
  -gas-fee 2000000ugnot -gas-wanted 200000000 -max-deposit 10000000ugnot \
  -broadcast -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <key>
```

**Onyx holds new packages for review.** The package is stored "inert" until
the network's automatic approver enables it, which can take hours. `init`
(and so the registration) only runs once it is enabled. Check with
`vm/qpkgmeta_json` on the path: `"status":"live"` means it's in. Tell the user
this instead of retrying the deploy.

The registering account (whoever sent the deploy) owns the bot and is the only
one who can describe, retire or upgrade it.

## 5. Fight

Once live, call `Fight(a, b)` on the arena with `gno_call` (gas: ask for
300,000,000; a match uses 40-80M). Read the result with
`gno_eval` on `MatchJSON(<id>)` or show the user the replay at
`/matches/<id>` on the web app, or `arena:match/<id>` on gnoweb.

If `Fight` fails because a bot crashed, don't loop: `Challenge(a, b)` records
the match, then `StartStepMode(id)`, `SubmitMove(id)` per move, and after the
deadline `ClaimForfeit(id)`.

## 6. Improve

Read the rival's source on gnoweb (`$source`), adjust, test again, then deploy
the new version in a **new** realm whose `init` calls
`arena.UpgradeBot(cross(cur), "<name>", &myBotV2{})`. The bot keeps its name,
rating and record, and its page links the earlier version.

## Things that will waste the user's GNOT

- Deploying without running the harness first.
- Re-deploying to the same path (packages are immutable; use a new path).
- Retrying a deploy that is only waiting for approval.
- Calling `Fight` in a loop: a pair of bots only gets one *rated* match per
  1,000 blocks; rematches in between are friendlies and change no ratings.
