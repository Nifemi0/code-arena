import Link from "next/link";
import type { MatchSummary } from "@/lib/types";

export function MatchList({ matches, empty = "No matches yet." }: { matches: MatchSummary[]; empty?: string }) {
  if (matches.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line/60">
      {matches.map((m) => {
        const aWon = m.winner === 0;
        const bWon = m.winner === 1;
        return (
          <li key={m.id}>
            <Link href={`/matches/${m.id}`} className="flex items-center gap-3 py-2.5 hover:bg-white/[0.02] rounded-md px-2 -mx-2">
              <span className="num w-10 text-xs text-muted">#{m.id}</span>
              <span className={`flex-1 truncate ${aWon ? "font-semibold text-a" : "text-text/80"}`}>{m.a}</span>
              <span className="num text-sm">
                {m.status === "finished" && !m.forfeit ? `${m.goldA} – ${m.goldB}` : m.forfeit ? "forfeit" : m.status}
              </span>
              <span className={`flex-1 truncate text-right ${bWon ? "font-semibold text-b" : "text-text/80"}`}>{m.b}</span>
              <span className="flex w-24 justify-end gap-1">
                {m.tournament > 0 && <span className="tag">cup</span>}
                {!m.rated && m.status === "finished" && <span className="tag">friendly</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
