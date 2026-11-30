import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotAvatar } from "@/components/BotAvatar";
import { JoinTournament } from "@/components/JoinTournament";
import { TxButton } from "@/components/TxButton";
import { getBots, getMatches, getTournament } from "@/lib/arena";

async function TournamentPageContent({ params }: PageProps<"/tournaments/[id]">) {
  await connection(); // chain data is read per request, never baked into the build
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [t, bots, recent] = await Promise.all([getTournament(id).catch(() => null), getBots(), getMatches("", 100)]);
  if (!t) notFound();

  const byId = new Map(recent.map((m) => [m.id, m]));
  const next = t.schedule.findIndex((s) => s.match === 0 || byId.get(s.match)?.status !== "finished");
  const inProgress = next >= 0 && t.schedule[next].match !== 0;

  return (
    <div className="space-y-6">
      <div className={`card flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left ${t.status === "finished" ? "glow-gold" : ""}`}>
        {t.status === "finished" && t.winner ? (
          <Link href={`/bots/${t.winner}`} className="float shrink-0">
            <BotAvatar name={t.winner} size={104} ring="#ffc53d" />
          </Link>
        ) : (
          <div className="font-display grid h-24 w-24 shrink-0 place-items-center rounded-full border border-line text-4xl text-gold">🏆</div>
        )}
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">Cup #{t.id} · {t.status}</p>
          <h1 className="font-display mt-1 text-4xl">{t.name}</h1>
          <p className="mt-2 text-muted">
            {t.status === "finished" && t.winner ? (
              <>
                Champion:{" "}
                <Link className="font-display text-gold hover:underline" href={`/bots/${t.winner}`}>
                  {t.winner}
                </Link>
              </>
            ) : (
              `${t.entrants.length}/${t.capacity} bots entered`
            )}
          </p>
        </div>
        {t.entrants.length > 0 && (
          <div className="flex -space-x-3">
            {t.entrants.map((e) => (
              <BotAvatar key={e} name={e} size={40} />
            ))}
          </div>
        )}
      </div>

      {t.status === "open for entries" && (
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-lg">Enter a bot</h2>
          <p className="text-sm text-muted">Only a bot&apos;s owner can enter it. The creator starts the tournament once enough bots are in.</p>
          <JoinTournament id={t.id} bots={bots.filter((b) => !b.retired && !t.entrants.includes(b.name)).map((b) => b.name)} />
          {t.entrants.length >= 2 && <TxButton func="StartTournament" args={[String(t.id)]} label="Start (creator only)" variant="ghost" />}
        </section>
      )}

      {t.status === "running" && next >= 0 && (
        <section className="card flex flex-wrap items-center gap-4 p-5">
          {inProgress ? (
            <span className="text-sm">
              <Link className="text-gold hover:underline" href={`/matches/${t.schedule[next].match}`}>
                Match #{t.schedule[next].match}
              </Link>{" "}
              is being played. Finish it from its page.
            </span>
          ) : (
            <>
              <span className="text-sm">
                Next: <b className="text-a">{t.schedule[next].a}</b> vs <b className="text-b">{t.schedule[next].b}</b>
              </span>
              <TxButton func="PlayTournament" args={[String(t.id)]} label="Play next game" />
              <TxButton func="NextTournamentMatch" args={[String(t.id)]} label="Create it for step mode" variant="ghost" />
            </>
          )}
        </section>
      )}

      {t.table.length > 0 && (
        <section className="card p-5">
          <h2 className="font-display mb-3 text-lg">Table</h2>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Bot</th>
                <th className="text-right">P</th>
                <th className="text-right">W</th>
                <th className="text-right">D</th>
                <th className="text-right">L</th>
                <th className="text-right">Gold</th>
                <th className="text-right">Pts</th>
              </tr>
            </thead>
            <tbody>
              {t.table.map((r, i) => (
                <tr key={r.bot}>
                  <td className="num text-muted">{i + 1}</td>
                  <td>
                    <Link className="flex items-center gap-2 font-semibold hover:text-gold" href={`/bots/${r.bot}`}>
                      <BotAvatar name={r.bot} size={28} />
                      {r.bot}
                    </Link>
                  </td>
                  <td className="num text-right">{r.played}</td>
                  <td className="num text-right">{r.wins}</td>
                  <td className="num text-right">{r.draws}</td>
                  <td className="num text-right">{r.losses}</td>
                  <td className="num text-right text-muted">
                    {r.goldFor}:{r.goldAgainst}
                  </td>
                  <td className="num text-right font-bold text-gold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {t.schedule.length > 0 && (
        <section className="card p-5">
          <h2 className="font-display mb-3 text-lg">Schedule</h2>
          <ol className="space-y-1.5 text-sm">
            {t.schedule.map((s, i) => {
              const m = s.match ? byId.get(s.match) : undefined;
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className="num w-6 text-muted">{i + 1}</span>
                  <span className="flex-1">
                    {s.a} <span className="text-muted">vs</span> {s.b}
                  </span>
                  {s.match ? (
                    <Link className="text-gold hover:underline" href={`/matches/${s.match}`}>
                      {m?.summary.replace(/^#\d+ /, "") ?? `match #${s.match}`}
                    </Link>
                  ) : (
                    <span className="text-muted">not played</span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function TournamentPage(props: PageProps<"/tournaments/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TournamentPageContent {...props} />
    </Suspense>
  );
}
