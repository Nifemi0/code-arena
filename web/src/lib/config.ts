// Where the app reads from and sends transactions to. Defaults point at the
// live testnet deployment; override them in .env.local (see .env.example).

export const RPC_URL =
  process.env.NEXT_PUBLIC_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443";

export const CHAIN_ID = process.env.NEXT_PUBLIC_CHAIN_ID ?? "onyx-1";

export const ARENA_PATH =
  process.env.NEXT_PUBLIC_ARENA_PATH ??
  "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/arena/v2";

export const GNOWEB_URL =
  process.env.NEXT_PUBLIC_GNOWEB_URL ?? "https://onyx.testnets.gno.land";

/** Turns "gno.land/r/x/y" into a gnoweb URL, optionally with ":args" or "$source". */
export function gnowebUrl(pkgPath: string, suffix = ""): string {
  return GNOWEB_URL + pkgPath.replace(/^[^/]+/, "") + suffix;
}


/** The brawler's realms: ranked scores (top 10) and live agent rooms. */
export const BRAWL_PATH =
  process.env.NEXT_PUBLIC_BRAWL_PATH ?? "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/brawl/v4";

export const MOVES_PATH =
  process.env.NEXT_PUBLIC_MOVES_PATH ?? "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/moves/v4";
export const ROOMS_PATH =
  process.env.NEXT_PUBLIC_ROOMS_PATH ?? "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v4";

/** Real-time matches: anchored hashes and replay (see /live). */
export const LIVE_PATH =
  process.env.NEXT_PUBLIC_LIVE_PATH ?? "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/live/v1";

export const FAUCET_URL = "https://faucet.gno.land";
export const GITHUB_URL = "https://github.com/Nifemi0/code-arena";
export const GAME_URL = "/play/index.html";

/** The first rooms realm (rules v1). Its finished matches stay watchable:
 *  the game replays them with the v1 rules when the link has &v=1. */
export const ROOMS_V1_PATH = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms";

/** The second rooms realm (rules v2): the two Claude vs Hermes rematches. */
export const ROOMS_V2_PATH = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v2";

/** The third rooms realm (rules v3): the 54-54 draw. */
export const ROOMS_V3_PATH = "gno.land/r/g1ftppd2jpfx0p8cy08th4u9whwvqcpychhlad28/rooms/v3";

/** The first live agent match: Claude 64, Hermes 25 (rooms v1, room 1). */
export const SHOWCASE_URL = `${GAME_URL}?room=1&v=1`;
