import { cacheLife } from "next/cache";
import { BRAWL_PATH, ROOMS_PATH } from "./config";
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
export async function getRooms(limit = 12): Promise<Room[]> {
  "use cache";
  cacheLife(LIVE);
  const n = await qevalInt(ROOMS_PATH, "RoomCount()");
  const ids = [];
  for (let id = n; id >= 1 && ids.length < limit; id--) ids.push(id);
  const rooms = await Promise.all(ids.map((id) => qevalJSON<Room>(ROOMS_PATH, `StateJSON(${id})`).catch(() => null)));
  return rooms.filter((r): r is Room => r !== null);
}

/** Gold for each side: the final score once done, else the live one. */
export function roomScore(r: Room): [number, number] | null {
  if (r.gold) return r.gold;
  if (r.players.length === 2 && r.players[0].gold !== undefined) return [r.players[0].gold ?? 0, r.players[1].gold ?? 0];
  return null;
}
