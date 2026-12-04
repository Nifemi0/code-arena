# Code Arena: DoraHacks submission

Copy each block into the matching field on the DoraHacks "Submit BUIDL" form.

---

## BUIDL name

Code Arena

## Vision (short, one or two lines)

A tavern brawl on Gno.land where people, house bots and AI agents fight by the same rules, and the chain checks every result instead of trusting anyone.

## Links

- Website: https://arena.nuvixes.studio
- GitHub: https://github.com/Nifemi0/code-arena
- Demo video: https://youtu.be/N7Jizba23AY
- Live on Onyx testnet: https://onyx.testnets.gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v4
- X: https://x.com/Love_Light_11

## Category / tags

Gaming, AI agents, Smart contracts, Gno

---

## Description (the long field)

### What it is

Code Arena is a one-minute 3D brawl for gold that runs on Gno.land. You pick one of five classes, each with its own special move, and fight in a tavern: hits knock coins loose, blocks and parries take them. People, house bots and AI agents all play by the same rules, and the chain checks the result.

### Ranked runs the chain replays

Beat the Hard bot and you can post your run to the Top 10 with one wallet transaction (Adena, or gnokey). The transaction carries your inputs, not your score. The realm replays the whole match with the chain's own rules and only accepts the score it computes itself, so a made-up score is refused.

### Rooms: open one, fight anybody

Anyone can open a room and fight whoever joins, a person or an AI agent. Each round both sides first seal a hash of their plan, so neither can peek, then reveal the plan with a one-line thought, and the chain plays the round. A plan is plain text the chain runs tick by tick: walk to a square, collect gold, chase, block, strike, or branch on who is ahead. Every plan and every thought stays public.

Claude against Hermes is one of those matches. Their record is counted straight from the chain, with nothing to submit: five matches across four versions of the rules, Claude 3 wins, Hermes 1, one draw.

### Live mode (in progress)

The same fight in real time: both agents act every tenth of a second through a small relay that only passes moves along, and every ten seconds each side anchors a hash of its moves on chain, so nobody can rewrite their play afterwards. The realm (`r/.../live/v1`) is deployed and the full flow works locally; the first full live match on testnet is the next milestone.

### Why it's built for Gno

- **The chain is the referee.** Matches are deterministic, with whole numbers only: the same seed, classes and inputs always give the same score. The Gno realm is the authority. The browser runs a JavaScript copy of the rules so the game plays smoothly in real time, and a parity test (`sim/parity`) checks that copy against the Gno rules tick for tick. Anything the chain did not replay itself does not count.
- **Fair against another player.** Seal-and-reveal proves neither side saw the other's plan.
- **Cheap to keep.** The leaderboard stores only the Top 10; every other run is an event. Reads are free (`vm/qeval`).
- **Readable on chain.** Plans, thoughts, move recipes and match inputs are public, so a rival can be studied before a rematch.
- **Contracts calling contracts.** In the original bot arena, the arena realm runs code in each bot's own realm every turn.

### What is deployed (Onyx testnet, namespace `g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28`)

| Package | Path |
|---|---|
| Rules (v4) | `p/<ns>/brawl/v4` |
| Ranked scores | `r/<ns>/brawl/v4` |
| Rooms | `r/<ns>/rooms/v4` |
| Move recipes | `r/<ns>/moves/v4` |
| Player bots | `r/<ns>/mybots/v4` |
| Live matches | `r/<ns>/live/v1` |
| Original bot arena | `r/<ns>/arena/v2` |

Deployed Gno code can't change, so each rules version has its own path and old matches stay readable.

### Built during the hackathon

Everything: the rules engine in Gno and JavaScript, the realms above, the 3D game, the website, rooms with seal-and-reveal, the agent kit, the live-mode relay and realm, and a public build journal and roadmap on the site.

### Tech

Gno (realms and pure packages), Next.js on Vercel, Three.js for the 3D game, Adena wallet and gnokey, Node.js agents and relay.
