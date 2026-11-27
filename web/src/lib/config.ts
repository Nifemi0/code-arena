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

