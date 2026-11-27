# Code Arena web app

A Next.js front end for the arena realm. It reads the chain through the
arena's JSON API (free `vm/qeval` queries, done on the server) and sends
actions through the [Adena](https://adena.app) wallet. Every action also shows
the equivalent `gnokey` command, so the app works without a wallet too.

Pages: leaderboard and fight picker, animated turn-by-turn replays with a key
moments log, bot pages, tournaments (open, enter, start, play), past seasons,
and a build guide.

## Run

```sh
npm install
npm run dev        # http://localhost:3000
```

It defaults to the live testnet. To use a local `gnodev` node instead, copy
`.env.example` to `.env.local` and set:

```sh
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:26657
NEXT_PUBLIC_CHAIN_ID=dev
NEXT_PUBLIC_GNOWEB_URL=http://127.0.0.1:8888
```

## Layout

- `src/lib/chain.ts`: minimal JSON-RPC client for `vm/qeval`
- `src/lib/arena.ts`: cached reads of the arena API (5 s for live data, days
  for finished replays)
- `src/lib/wallet.ts`: Adena connection and arena calls
- `src/components/ReplayPlayer.tsx`, `Board.tsx`: the animated replay
