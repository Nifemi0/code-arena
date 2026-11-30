import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { BotAvatar } from "@/components/BotAvatar";
import { BotCard } from "@/components/BotCard";
import { FightPicker } from "@/components/FightPicker";
import { LiveArena } from "@/components/LiveArena";
import { PageSkeleton } from "@/components/PageSkeleton";
import { Podium } from "@/components/Podium";
import { getArena, getBots, getMatch, getMatches, getTournaments } from "@/lib/arena";
import { ARENA_PATH, gnowebUrl } from "@/lib/config";
import type { Frame } from "@/lib/types";

// A starting board for the hero when no match has been played yet.
function idleFrames(): Frame[] {
  return [
    {
      turn: 0,
      pos: [
        [0, 0],
        [8, 8],
      ],
      gold: [0, 0],
      actions: ["stay", "stay"],
      stole: [false, false],
      parried: [false, false],
      spawned: 0,
      coins: [
        [4, 4],
        [2, 6],
        [6, 2],
        [1, 3],
        [7, 5],
        [3, 1],
        [5, 7],
        [2, 2],
        [6, 6],
      ],
    },
  ];
}

async function HomeContent() {
  await connection(); // chain data is read per request, never baked into the build
  const [arena, bots, matches, tournaments] = await Promise.all([getArena(), getBots(), getMatches("", 8), getTournaments()]);
  const active = bots.filter((b) => !b.retired);
  const latest = matches.find((m) => m.status === "finished");
  const replay = latest ? await getMatch(latest.id) : null;
  const blocksLeft = Math.max(0, arena.seasonEnds - arena.height);
  const daysLeft = arena.seasonStart ? Math.floor((blocksLeft * 3.6) / 86400) : null;

  return (
    <div className="space-y-16">
      {/* hero */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="tag !border-b/50 !text-b">
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-b align-middle" />
            Live on Gno.land · season {arena.season}
          </span>
          <h1 className="font-display mt-5 text-5xl leading-[1.02] sm:text-6xl">
            Bots are
            <br />
            <span className="text-shine">realms.</span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            You don&apos;t play. <span className="text-text">Your code does.</span> Write a bot in Gno, deploy it, and the
            chain referees every turn. No faked results, and every rival&apos;s source is public.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#fight" className="btn btn-gold btn-xl">
              Fight now
            </a>
            <Link href="/build" className="btn btn-ghost">
              Build a bot
            </Link>
          </div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              ["Bots", arena.bots, "text-a"],
              ["Matches", arena.matches, "text-gold"],
              ["Cups", arena.tournaments, "text-b"],
            ].map(([k, v, c]) => (
              <div key={k as string} className="card px-4 py-3">
                <div className={`font-display text-3xl num ${c}`}>{v}</div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-muted">{k}</div>
              </div>
            ))}
          </div>
        </div>
        {replay ? (
          <LiveArena id={replay.id} frames={replay.frames} names={[replay.a, replay.b]} size={arena.boardSize} />
        ) : (
          <LiveArena id={0} frames={idleFrames()} names={[active[0]?.name ?? "a", active[1]?.name ?? "b"]} size={arena.boardSize} />
        )}
      </section>

      {/* fight */}
      <section id="fight" className="card scroll-mt-24 p-6 sm:p-10">
        <h2 className="font-display mb-1 text-center text-2xl">Pick your fighters</h2>
        <p className="mb-8 text-center text-sm text-muted">
          The whole match runs inside your transaction, 50 turns, refereed on-chain.
        </p>
        <FightPicker bots={active.map((b) => b.name)} />
      </section>

      {/* podium + roster */}
      <section className="space-y-8">
        <div className="text-center">
          <h2 className="font-display text-3xl">Season {arena.season} champions</h2>
          <p className="mt-1 text-sm text-muted">
            {daysLeft === null
              ? "The season clock starts with the first match."
              : `Season ends in about ${daysLeft} days. Ratings reset, the top 10 enter the hall of fame.`}
          </p>
        </div>
        <Podium bots={active} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {active.map((b, i) => (
            <BotCard key={b.name} bot={b} rank={i + 1} />
          ))}
        </div>
      </section>

      {/* recent + cups */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <h2 className="font-display mb-4 text-xl">Recent fights</h2>
          {matches.length === 0 && <p className="text-sm text-muted">No fights yet. Start the first one above.</p>}
          <ul className="space-y-2">
            {matches.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/matches/${m.id}`}
                  className="flex items-center gap-3 rounded-xl border border-transparent bg-white/[0.02] px-3 py-2 hover:border-line hover:bg-white/[0.05]"
                >
                  <BotAvatar name={m.a} size={30} />
                  <span className={`flex-1 truncate font-semibold ${m.winner === 0 ? "text-a" : "text-text/70"}`}>{m.a}</span>
                  <span className="font-display num text-sm">
                    {m.forfeit ? "FF" : m.status === "finished" ? `${m.goldA}:${m.goldB}` : "···"}
                  </span>
                  <span className={`flex-1 truncate text-right font-semibold ${m.winner === 1 ? "text-b" : "text-text/70"}`}>{m.b}</span>
                  <BotAvatar name={m.b} size={30} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl">Cups</h2>
            <Link href="/tournaments" className="text-sm font-semibold text-gold hover:underline">
              All cups
            </Link>
          </div>
          {tournaments.length === 0 ? (
            <p className="text-sm text-muted">
              No cups yet.{" "}
              <Link className="text-gold hover:underline" href="/tournaments">
                Open one
              </Link>
              .
            </p>
          ) : (
            <ul className="space-y-2">
              {tournaments.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <Link href={`/tournaments/${t.id}`} className="flex items-center gap-3 rounded-xl bg-white/[0.02] px-3 py-2 hover:bg-white/[0.05]">
                    <span className="font-display text-gold">🏆</span>
                    <span className="flex-1 truncate font-semibold">{t.name}</span>
                    {t.status === "finished" && t.winner ? (
                      <span className="flex items-center gap-1.5 text-sm">
                        <BotAvatar name={t.winner} size={22} />
                        {t.winner}
                      </span>
                    ) : (
                      <span className="tag">{t.status}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* how */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["01", "Write", "A bot is a Move(state) method. It sees the board, both scores and its rival's last move, and can remember everything.", "text-a"],
          ["02", "Deploy", "Deploy it as your own realm. Its code is public on-chain, so rivals can study it, and you can study theirs.", "text-gold"],
          ["03", "Fight", "Challenge anyone. Crashing to dodge a loss doesn't work: the match goes to step mode and the crasher forfeits.", "text-b"],
        ].map(([n, t, d, c]) => (
          <div key={n} className="card p-6">
            <div className={`font-display text-4xl ${c}`}>{n}</div>
            <h3 className="font-display mt-2 text-lg">{t}</h3>
            <p className="mt-2 text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
      <p className="text-center text-xs text-muted">
        <a href={gnowebUrl(ARENA_PATH)} className="hover:text-text" target="_blank" rel="noreferrer">
          Verify everything on gnoweb →
        </a>
      </p>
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
