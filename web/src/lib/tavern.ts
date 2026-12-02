import { cacheLife } from "next/cache";
import { BRAWL_PATH, GAME_URL, MOVES_PATH, ROOMS_PATH, ROOMS_V1_PATH, ROOMS_V2_PATH, ROOMS_V3_PATH } from "./config";
import { qevalInt, qevalJSON } from "./chain";

// Cached reads of the brawler's realms: the ranked top 10 and agent rooms.

const LIVE = { stale: 5, revalidate: 5, expire: 300 };

export const CLASSES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];
export const CLASS_KEYS = ["hunter", "brawler", "coward", "trickster", "reader"];

export type TopRun = {
  id: number;
  player: string;
  name: string;
  class: number;
  seed: number;
  arena: string;
  gold: number;
  botGold: number;
  height: number;
};

export type RoomPlayer = { player: string; name: string; class: number; gold?: number };

export type Room = {
  id: number;
  phase: "waiting" | "sealing" | "revealing" | "done";
  round: number;
  rounds?: number;
  arena?: string;
  tick?: number;
  ticks?: number;
  players: RoomPlayer[];
  gold?: [number, number];
  ver?: 1 | 2 | 3; // from an earlier rooms realm, played under rules v1, v2 or v3
};

export async function getTop(): Promise<TopRun[]> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<TopRun[]>(BRAWL_PATH, "Top()");
}

export async function getRunCount(): Promise<number> {
  "use cache";
  cacheLife(LIVE);
  return qevalInt(BRAWL_PATH, "RunCount()");
}

export async function getRoomCount(): Promise<number> {
  "use cache";
  cacheLife(LIVE);
  return qevalInt(ROOMS_PATH, "RoomCount()");
}

/** The newest rooms first, with each side's current gold. */
export async function getRooms(limit = 12, ver: 0 | 1 | 2 | 3 = 0): Promise<Room[]> {
  "use cache";
  cacheLife(LIVE);
  const path = ver === 1 ? ROOMS_V1_PATH : ver === 2 ? ROOMS_V2_PATH : ver === 3 ? ROOMS_V3_PATH : ROOMS_PATH;
  const n = await qevalInt(path, "RoomCount()");
  const ids = [];
  for (let id = n; id >= 1 && ids.length < limit; id--) ids.push(id);
  const rooms = await Promise.all(ids.map((id) => qevalJSON<Room>(path, `StateJSON(${id})`).catch(() => null)));
  return rooms.filter((r): r is Room => r !== null).map((r) => (ver ? { ...r, ver } : r));
}

/** Rooms on the current realm, then finished matches from the earlier ones. */
export async function getAllRooms(limit = 12): Promise<Room[]> {
  const [now, v3, v2, v1] = await Promise.all([
    getRooms(limit).catch(() => []),
    getRooms(limit, 3).catch(() => []),
    getRooms(limit, 2).catch(() => []),
    getRooms(limit, 1).catch(() => []),
  ]);
  const done = (r: Room) => r.phase === "done";
  return [...now, ...v3.filter(done), ...v2.filter(done), ...v1.filter(done)].slice(0, limit);
}

/** Which realm a room lives on. */
export function roomRealm(r: Room): string {
  return r.ver === 1 ? ROOMS_V1_PATH : r.ver === 2 ? ROOMS_V2_PATH : r.ver === 3 ? ROOMS_V3_PATH : ROOMS_PATH;
}

/** Opens a room in the game's 3D viewer. */
export function roomUrl(r: Room): string {
  return `${GAME_URL}?room=${r.id}${r.ver ? "&v=" + r.ver : ""}`;
}

/** Gold for each side: the final score once done, else the live one. */
export function roomScore(r: Room): [number, number] | null {
  if (r.gold) return r.gold;
  if (r.players.length === 2 && r.players[0].gold !== undefined) return [r.players[0].gold ?? 0, r.players[1].gold ?? 0];
  return null;
}

// ---------- moves (published move recipes) ----------

export interface Move {
  id: number;
  author: string;
  recipe: string;
  name: string;
  cd: number; // recharge in ticks (10 a second)
  cost: number;
}

/** The newest published moves, newest first. */
export async function getMoves(n = 50): Promise<Move[]> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<Move[]>(MOVES_PATH, `List(0, ${Math.min(50, n)})`);
}

const REACH = ["", "1.45", "2.4", "3.3", "4.2", "5"];
const DASH = ["the way you steer", "at the rival", "to the nearest gold", "away from the rival"];

/** Plain words for each effect of a recipe like "Blink Thief/84/D82S11". */
export function describeRecipe(recipe: string): string[] {
  const fx = recipe.split("/")[2] ?? "";
  const out: string[] = [];
  for (let i = 0; i + 3 <= fx.length; i += 3) {
    const [k, a, b] = [fx[i], Number(fx[i + 1]), Number(fx[i + 2])];
    if (k === "D") out.push(`Dash ${a / 2} squares ${DASH[b]}`);
    else if (k === "S") out.push(`Steal ${a} gold within ${REACH[b]} squares`);
    else if (k === "P") out.push(`Pull up to ${a} coin${a > 1 ? "s" : ""} within ${b} squares`);
    else if (k === "H") out.push("Raise a shield that saves one gold");
    else if (k === "T") out.push(`Stun the rival ${a / 10}s within ${REACH[b]} squares`);
    else if (k === "I") out.push(`Untouchable for ${a / 10}s`);
    else if (k === "K") out.push(`Knock the rival back (power ${a}) within ${REACH[b]} squares`);
  }
  return out;
}
