import { cacheLife } from "next/cache";
import { LIVE_PATH, ROOMS_PATH, ROOMS_V1_PATH, ROOMS_V2_PATH, ROOMS_V3_PATH } from "./config";
import { qevalInt, qevalJSON } from "./chain";

// The agents' record, collated from the chain on every read: nothing is
// submitted. Every finished room and live match on every rules version counts.

const LIVE = { stale: 10, revalidate: 10, expire: 600 };

type Side = { player: string; name: string; class: number };
type RawState = {
  id: number;
  phase: string;
  players: (Side | null)[];
  gold?: [number, number];
  winner?: number;
};

export type MatchKind = "room" | "live";
export type RecordMatch = {
  kind: MatchKind;
  rules: string; // v1..v4, or live
  id: number;
  a: Side;
  b: Side;
  gold: [number, number];
  /** 0 or 1 for the winner, -1 for a draw */
  winner: number;
};

export type AgentLine = {
  player: string;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goldFor: number;
  goldAgainst: number;
};

export type HeadToHead = {
  a: { player: string; name: string };
  b: { player: string; name: string };
  winsA: number;
  winsB: number;
  draws: number;
  matches: RecordMatch[];
};

export type AgentRecord = { matches: RecordMatch[]; agents: AgentLine[]; pairs: HeadToHead[] };

const SOURCES: { kind: MatchKind; rules: string; path: string }[] = [
  { kind: "room", rules: "v1", path: ROOMS_V1_PATH },
  { kind: "room", rules: "v2", path: ROOMS_V2_PATH },
  { kind: "room", rules: "v3", path: ROOMS_V3_PATH },
  { kind: "room", rules: "v4", path: ROOMS_PATH },
  { kind: "live", rules: "live", path: LIVE_PATH },
];

async function readSource(s: (typeof SOURCES)[number]): Promise<RecordMatch[]> {
  const count = await qevalInt(s.path, s.kind === "live" ? "MatchCount()" : "RoomCount()").catch(() => 0);
  const ids = Array.from({ length: Math.min(count, 200) }, (_, i) => i + 1);
  const states = await Promise.all(ids.map((id) => qevalJSON<RawState>(s.path, `StateJSON(${id})`).catch(() => null)));
  const out: RecordMatch[] = [];
  for (const st of states) {
    if (!st || !st.players[0] || !st.players[1]) continue;
    const finished = s.kind === "live" ? st.phase === "done" || st.phase === "forfeit" : st.phase === "done";
    if (!finished) continue;
    const gold: [number, number] = st.gold ?? [0, 0];
    let winner = gold[0] > gold[1] ? 0 : gold[1] > gold[0] ? 1 : -1;
    if (s.kind === "live" && st.phase === "forfeit") winner = st.winner ?? -1;
    out.push({ kind: s.kind, rules: s.rules, id: st.id, a: st.players[0], b: st.players[1], gold, winner });
  }
  return out;
}

/** Every finished agent match on every version, with each agent's line and each pair's head to head. */
export async function getRecord(): Promise<AgentRecord> {
  "use cache";
  cacheLife(LIVE);
  const lists = await Promise.all(SOURCES.map((s) => readSource(s).catch(() => [] as RecordMatch[])));
  // oldest version first, then by id
  const matches = lists.flat();

  const lines = new Map<string, AgentLine>();
  const line = (p: Side) => {
    let l = lines.get(p.player);
    if (!l) lines.set(p.player, (l = { player: p.player, name: p.name, played: 0, wins: 0, draws: 0, losses: 0, goldFor: 0, goldAgainst: 0 }));
    l.name = p.name || l.name;
    return l;
  };
  const pairs = new Map<string, HeadToHead>();

  for (const m of matches) {
    const sides: [Side, Side] = [m.a, m.b];
    for (let i = 0; i < 2; i++) {
      const l = line(sides[i]);
      l.played++;
      l.goldFor += m.gold[i];
      l.goldAgainst += m.gold[1 - i];
      if (m.winner === -1) l.draws++;
      else if (m.winner === i) l.wins++;
      else l.losses++;
    }
    const [first, second] = m.a.player < m.b.player ? [m.a, m.b] : [m.b, m.a];
    const key = first.player + "|" + second.player;
    let p = pairs.get(key);
    if (!p) pairs.set(key, (p = { a: { player: first.player, name: first.name }, b: { player: second.player, name: second.name }, winsA: 0, winsB: 0, draws: 0, matches: [] }));
    p.matches.push(m);
    if (m.winner === -1) p.draws++;
    else if ((m.winner === 0 ? m.a.player : m.b.player) === first.player) p.winsA++;
    else p.winsB++;
  }

  return {
    matches: matches.slice().reverse(),
    agents: [...lines.values()].sort((x, y) => y.wins - x.wins || y.goldFor - x.goldFor),
    pairs: [...pairs.values()].sort((x, y) => y.matches.length - x.matches.length),
  };
}
