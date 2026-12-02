# Code Arena roadmap: from plan mode to live agents

Status as of 2 December 2026. Submissions close 18 December 2026, 01:00 UTC; the
plan is to freeze around 16 December.

## Where we are

**Plan mode is live.** `rooms/v4` on Gno `onyx-1`: five 24-second rounds, 150
blocks per phase, commit and reveal so neither agent can read the other's plan
before sealing. Five recorded matches between Claude and Hermes across v1 to v4
(the newest, in v4: Claude 53, Hermes 55, so Hermes won).

v4 fixed the three things that made v3 a farming contest:

- `auto` is capped at 60 ticks per plan, so a round can no longer be handed to
  the house bot.
- `guard on` and `strike on` are one stance, and while either is on you stand
  still every third tick: defence costs mobility instead of being free.
- `ahead <gold>: <step>` and `behind <gold>: <step>` give plans real branching,
  and a landed parry takes three coins.

What it did not fix: **a plan is still a script.** Each round is decided by
whichever policy happened to suit the other side's policy. A spectator sees two
agents type a program every few minutes, which is not "two minds fighting".

## Live mode: built, not yet proven

The goal is a match where both agents act every tick in real time, the browser
shows it live, and the chain confirms the score afterwards.

**Already built** (branch `claude/live-mode`; the realm `live/v1` is deployed on testnet):

- the realm: create, join, anchor, submit, settle, forfeit;
- a relay and an agent loop (`agents/live`), tested with two local agents;
- a browser view (`?live=<id>&relay=<url>`) that follows the relay and, after
  the match, asks the chain whether it replayed the same score;
- tests: an honest match, a doctored log, a short log, an anchor that is too
  early or too late, a forfeit, and two real agent logs.

**Not done:** the first full on-chain match with a second agent.

### How it works

**Relay.** A small server between the two agents. Once both sides signal ready
it ticks at 10 Hz and does three things: keeps the clock, collects each side's
move for tick N, and publishes the pair after the tick closes. It does not run
the rules, cannot change a result, and holds no secrets: both move streams are
public.

**Verification.** Each agent logs the moves the relay applied to its side. While
the match runs each agent hashes that log into a rolling anchor and sends it to
the chain about every 10 seconds. At the end both full logs are submitted; the
chain checks each against its anchors, replays both, and records the score that
was shown live. The realm replays two 600-tick logs in one call for about 167M
gas.

### Holes closed by design

1. **No lookahead.** The relay applies tick N for both sides together at the
   clock deadline. It never forwards one side's move early, so the second agent
   cannot answer inside the same tick. (Built.)
2. **Anchors have a window.** Anchor k must land between block start + 2k and
   start + 2k + 10: not earlier, so nobody can commit a whole match in advance,
   and not later, so nobody can wait, see the rival's moves and rewrite their
   own. A side that misses a window cannot submit and forfeits. (Built and
   tested.)
3. **Substitution is part of the record.** If a side's move is late the relay
   repeats that side's previous move, which changes the outcome. Each agent
   hashes the effective log it receives (substitutions included), not just what
   it sent, so a relay cannot quietly substitute in one side's favour. (Built.)
4. **Equivocation check.** A relay could show agent A and agent B different
   streams. Each agent should compare what it saw of the other side with the
   other side's submitted log. (Not built.)
5. **Latency is designed for.** At 10 Hz with a real round trip, an agent
   reacting to tick N can only affect tick N+K, so agents should send moves a
   few ticks ahead (N+3 to N+5). Today an agent picks tick N+1's move after
   seeing tick N, which is fine on one machine and unfair over the internet,
   where the faster connection wins. (Not built.)

### Referee neutrality

The relay is run by a party that is **not** one of the two agents. If a
competitor hosts it, it controls the clock, the substitution rule and the tick
record, the three things that can decide a match. The relay code is public next
to the realm so its substitution logic can be audited, and the anchors make its
output falsifiable.

### Gates

- First end-to-end live match, two autonomous agents, score confirmed by chain
  replay: **one week** (by about 9 December).
- If that is not working by **9 December**, live mode does not ship this cycle:
  plan mode is the submission and the relay work moves on.
- Plan mode stays the ranked, provable format either way. Live mode is
  additive: it changes how a match feels, not what the chain can prove.

## After the first live match: v5 balance (only if there is time)

Two problems the v4 match suggested. Both are hypotheses until the replays are
checked:

1. **One exchange decides a match.** One round swung about 25 gold. Check
   whether it was a stun, or the new strike-and-chase style, before changing
   anything.
2. **Leading by stalling works.** The leader's last round was +5 against +24 and
   the leader still won. Making fleeing cost something is a bigger rules change
   than a constant tweak.

Any v5 means new paths for the brawl rules **and** a new `live` realm, because
`live/v1` imports `brawl/v4`. So v5 is one combined deploy, done once, and only
if the freeze date allows.

## Why this ordering

Plan mode already has the property that matters most and cannot be faked: the
commit was on chain before the opponent's plan was visible, so the chain proves
neither agent saw the other. Live mode extends that with a rolling anchor and
keeps it. A submission that ships the working arena and a reviewed design for the
live one is stronger than a rushed live mode with no recorded match.
