// Shapes returned by the arena's JSON read API (r/.../arena/api.gno).

export interface ArenaInfo {
  bots: number;
  matches: number;
  tournaments: number;
  season: number;
  seasonStart: number;
  seasonEnds: number;
  height: number;
  seasonLength: number;
  moveTimeout: number;
  ratedCooldown: number;
  boardSize: number;
  turns: number;
}

export interface Bot {
  name: string;
  realm: string;
  owner: string;
  kind: "function" | "realm";
  description: string;
  version: number;
  retired: boolean;
  rating: number;
  seasonWins: number;
  seasonLosses: number;
  seasonDraws: number;
  wins: number;
  losses: number;
  draws: number;
  forfeits: number;
  registered: number;
  previousVersions?: string[];
}

export interface MatchSummary {
  id: number;
  a: string;
  b: string;
  status: "pending" | "step mode" | "finished";
  turn: number;
  goldA: number;
  goldB: number;
  winner: number; // 0, 1, or -1 for a draw
  forfeit: boolean;
  reason: string;
  rated: boolean;
  delta: number;
  season: number;
  tournament: number;
  created: number;
  settled: number;
  summary: string;
  waitingFor?: string;
  deadline?: number;
}

export type Pos = [number, number];

export interface Frame {
  turn: number;
  pos: [Pos, Pos];
  gold: [number, number];
  actions: [string, string];
  stole: [boolean, boolean];
  parried: [boolean, boolean];
  spawned: number;
  coins: Pos[];
}

export interface Match extends MatchSummary {
  seed: number;
  frames: Frame[];
}

export interface TournamentSummary {
  id: number;
  name: string;
  creator: string;
  created: number;
  capacity: number;
  status: "open for entries" | "running" | "finished";
  winner: string;
  entrants: string[];
}

export interface Standing {
  bot: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goldFor: number;
  goldAgainst: number;
  points: number;
}

export interface Tournament extends TournamentSummary {
  table: Standing[];
  schedule: { a: string; b: string; match: number }[];
}

export interface Season {
  season: number;
  top: { bot: string; rating: number; wins: number; losses: number; draws: number }[];
}
