import { cacheLife } from "next/cache";
import { ARENA_PATH } from "./config";
import { goString, qevalJSON } from "./chain";
import type { ArenaInfo, Bot, Match, MatchSummary, Season, Tournament, TournamentSummary } from "./types";

// Cached reads of the arena's JSON API. Lists refresh every few seconds; a
// finished match never changes, so its replay can be kept much longer.

// Fresh for 5 s, then served while refreshing in the background, dropped after 5 min.
const LIVE = { stale: 5, revalidate: 5, expire: 300 };

export async function getArena(): Promise<ArenaInfo> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<ArenaInfo>(ARENA_PATH, "ArenaJSON()");
}

export async function getBots(): Promise<Bot[]> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<Bot[]>(ARENA_PATH, "BotsJSON()");
}

export async function getBot(name: string): Promise<Bot> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<Bot>(ARENA_PATH, `BotJSON(${goString(name)})`);
}

export async function getMatches(bot = "", limit = 20): Promise<MatchSummary[]> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<MatchSummary[]>(ARENA_PATH, `MatchesJSON(${goString(bot)}, ${limit})`);
}

export async function getMatch(id: number): Promise<Match> {
  "use cache";
  const m = await qevalJSON<Match>(ARENA_PATH, `MatchJSON(${id})`);
  if (m.status === "finished") {
    cacheLife("days");
  } else {
    cacheLife(LIVE);
  }
  return m;
}

export async function getTournaments(): Promise<TournamentSummary[]> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<TournamentSummary[]>(ARENA_PATH, "TournamentsJSON()");
}

export async function getTournament(id: number): Promise<Tournament> {
  "use cache";
  cacheLife(LIVE);
  return qevalJSON<Tournament>(ARENA_PATH, `TournamentJSON(${id})`);
}

export async function getSeasons(): Promise<Season[]> {
  "use cache";
  cacheLife("minutes");
  return qevalJSON<Season[]>(ARENA_PATH, "SeasonsJSON()");
}
