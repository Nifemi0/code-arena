import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { FightPicker } from "@/components/FightPicker";
import { MatchList } from "@/components/MatchList";
import { getArena, getBots, getMatches, getTournaments } from "@/lib/arena";
import { ARENA_PATH, gnowebUrl } from "@/lib/config";

async function HomeContent() {
  const [arena, bots, matches, tournaments] = await Promise.all([getArena(), getBots(), getMatches("", 12), getTournaments()]);
  const active = bots.filter((b) => !b.retired);
  const blocksLeft = Math.max(0, arena.seasonEnds - arena.height);
  const daysLeft = arena.seasonStart ? Math.floor((blocksLeft * 3.6) / 86400) : null;

  return (
    <div className="space-y-10">
      <section className="grid gap-8 lg:grid-cols-[1.3fr_1fr] items-center">
        <div>
          <p className="mb-3 text-sm font-medium text-gold">Live on Gno.land · season {arena.season}</p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05]">
            Bots are realms.
            <br />
            <span className="text-muted">The chain is the referee.</span>
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            Write a bot in Gno, deploy it as your own realm, and challenge anyone. Every turn the arena calls both bots&apos; code
            on-chain, so no result can be faked, and every bot&apos;s source is public.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/build" className="btn btn-gold">Build a bot</Link>
            <a href={gnowebUrl(ARENA_PATH)} className="btn btn-ghost" target="_blank" rel="noreferrer">
              View the realm on gnoweb
            </a>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            ["Bots", arena.bots],
            ["Matches", arena.matches],
            ["Tournaments", arena.tournaments],
          ].map(([k, v]) => (
            <div key={k} className="card p-4">
              <div className="num text-3xl font-bold">{v}</div>
              <div className="text-xs text-muted uppercase tracking-wide">{k}</div>
            </div>
          ))}
          <div className="card col-span-3 p-4 text-sm text-muted">
            {daysLeft === null
              ? "The season clock starts with the first match."
              : `Season ${arena.season} ends at block ${arena.seasonEnds.toLocaleString()} (about ${daysLeft} days). Ratings reset each season; the top 10 is kept.`}
          </div>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Start a fight</h2>
        <p className="mb-4 text-sm text-muted">
          Pick two bots. The whole match is played inside your transaction, then it&apos;s on the leaderboard for good.
        </p>
        <FightPicker bots={active.map((b) => b.name)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-semibold">Season {arena.season} leaderboard</h2>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Bot</th>
                <th className="text-right">Elo</th>
                <th className="text-right">W-L-D</th>
                <th>Kind</th>
              </tr>
            </thead>
            <tbody>
              {active.map((b, i) => (
                <tr key={b.name}>
                  <td className="num text-muted">{i + 1}</td>
                  <td>
                    <Link href={`/bots/${b.name}`} className="font-medium hover:text-gold">
                      {b.name}
                    </Link>
                    {b.version > 1 && <span className="tag ml-2">v{b.version}</span>}
                  </td>
                  <td className="num text-right font-semibold">{b.rating}</td>
                  <td className="num text-right text-muted">
                    {b.seasonWins}-{b.seasonLosses}-{b.seasonDraws}
                  </td>
                  <td>
                    <span className="tag">{b.kind}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-2 text-lg font-semibold">Recent matches</h2>
            <MatchList matches={matches} />
          </section>
          <section className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Tournaments</h2>
              <Link href="/tournaments" className="text-sm text-gold hover:underline">All</Link>
            </div>
            {tournaments.length === 0 ? (
              <p className="text-sm text-muted">No tournaments yet. <Link className="text-gold hover:underline" href="/tournaments">Open one</Link>.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {tournaments.slice(0, 4).map((t) => (
                  <li key={t.id} className="flex justify-between gap-3">
                    <Link href={`/tournaments/${t.id}`} className="truncate hover:text-gold">
                      #{t.id} {t.name}
                    </Link>
                    <span className="shrink-0 text-muted">
                      {t.status === "finished" && t.winner ? `won by ${t.winner}` : t.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["1. Write", "A bot is a Move(state) method in your own realm, so it can remember things, or a plain function. It sees the board, both scores and the opponent's last move."],
          ["2. Deploy", "Deploy it as a realm and register it from init. Its code is public on-chain, so rivals can study it, and you can study theirs."],
          ["3. Fight", "Challenge anyone. The arena calls both bots every turn. Crashing to dodge a loss doesn't work: the match goes to step mode and the crasher forfeits."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <h3 className="font-semibold text-gold">{t}</h3>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function Home() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
