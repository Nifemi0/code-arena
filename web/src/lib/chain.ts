import { RPC_URL } from "./config";

// Minimal client for read-only queries against a gno.land node over its
// JSON-RPC API. Writes go through the user's wallet instead (see wallet.ts).

function b64encode(s: string): string {
  return Buffer.from(s, "utf8").toString("base64");
}

function b64decode(s: string): string {
  return Buffer.from(s, "base64").toString("utf8");
}

export class ChainError extends Error {}

async function abciQuery(path: string, data: string): Promise<string> {
  const res = await fetch(RPC_URL.replace(/:443$/, ""), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: { path, data: b64encode(data) },
    }),
  });
  if (!res.ok) throw new ChainError(`RPC ${res.status}`);
  const body = await res.json();
  const response = body?.result?.response;
  const base = response?.ResponseBase ?? response;
  if (base?.Error) {
    const log: string = base.Log ?? "";
    const msg = log.match(/Data: (?:[a-zA-Z.]+\{[^}]*\}|(.+))/)?.[1] ?? "query failed";
    throw new ChainError(msg.trim());
  }
  return base?.Data ? b64decode(base.Data) : "";
}

/**
 * Evaluates an expression in a realm, e.g. qeval("gno.land/r/x/arena", "BotsJSON()"),
 * and returns the string result. The node answers in Go syntax: ("..." string).
 */
export async function qevalString(pkgPath: string, expr: string): Promise<string> {
  const out = await abciQuery("vm/qeval", `${pkgPath}.${expr}`);
  const m = out.match(/^\("([\s\S]*)" string\)\s*$/);
  if (!m) throw new ChainError(`unexpected answer: ${out.slice(0, 120)}`);
  return unquoteGo(m[1]);
}

/** Like qevalString, then parses the result as JSON. */
export async function qevalJSON<T>(pkgPath: string, expr: string): Promise<T> {
  return JSON.parse(await qevalString(pkgPath, expr)) as T;
}

/** Undoes Go's strconv.Quote for the escapes it produces. */
function unquoteGo(s: string): string {
  const json = s
    .replace(/\\x([0-9a-fA-F]{2})/g, "\\u00$1")
    .replace(/\\U([0-9a-fA-F]{8})/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\\a/g, "\\u0007")
    .replace(/\\v/g, "\\u000b");
  return JSON.parse(`"${json}"`);
}

/** Quotes a string argument for a qeval expression. */
export function goString(s: string): string {
  return JSON.stringify(s);
}

/** Evaluates an expression that returns an int, e.g. RoomCount(). */
export async function qevalInt(pkgPath: string, expr: string): Promise<number> {
  const out = await abciQuery("vm/qeval", `${pkgPath}.${expr}`);
  const m = out.match(/^\((-?\d+) int\)/);
  if (!m) throw new ChainError(`unexpected answer: ${out.slice(0, 120)}`);
  return Number(m[1]);
}
