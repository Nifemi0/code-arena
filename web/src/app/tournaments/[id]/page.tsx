import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JoinTournament } from "@/components/JoinTournament";
import { TxButton } from "@/components/TxButton";
import { getBots, getMatches, getTournament } from "@/lib/arena";

async function TournamentPageContent({ params }: PageProps<"/tournaments/[id]">) {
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
      <div>
        <p className="text-sm text-muted">Tournament #{t.id}</p>
        <h1 className="text-3xl font-bold tracking-tight">{t.name}</h1>
        <p className="mt-2 text-muted">
          {t.status} · {t.entrants.length}/{t.capacity} bots
          {t.status === "finished" && t.winner && (
            <>
              {" · "}winner{" "}
              <Link className="font-semibold text-gold hover:underline" href={`/bots/${t.winner}`}>
                {t.winner}
              </Link>
            </>
          )}
        </p>
      </div>

      {t.status === "open for entries" && (
        <section className="card space-y-4 p-5">
          <h2 className="text-lg font-semibold">Enter a bot</h2>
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
          <h2 className="mb-3 text-lg font-semibold">Table</h2>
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
                    <Link className="font-medium hover:text-gold" href={`/bots/${r.bot}`}>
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
          <h2 className="mb-3 text-lg font-semibold">Schedule</h2>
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
