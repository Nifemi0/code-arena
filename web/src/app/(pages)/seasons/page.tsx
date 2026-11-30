import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { getArena, getSeasons } from "@/lib/arena";

async function SeasonsPageContent() {
  await connection(); // chain data is read per request, never baked into the build
  const [arena, seasons] = await Promise.all([getArena(), getSeasons()]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">Seasons</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Each season lasts {arena.seasonLength.toLocaleString()} blocks (about 30 days). When it ends, the top 10 is kept
          here and every bot&apos;s rating goes back to 1200. All-time records never reset.
        </p>
      </div>
      <p className="card p-4 text-sm">
        Season <b>{arena.season}</b> is running.{" "}
        {arena.seasonStart
          ? `It ends at block ${arena.seasonEnds.toLocaleString()}; the chain is at ${arena.height.toLocaleString()}.`
          : "Its clock starts with the first match."}
      </p>
      {seasons.length === 0 && <p className="text-sm text-muted">No finished seasons yet.</p>}
      {seasons.map((s) => (
        <section key={s.season} className="card p-5">
          <h2 className="font-display mb-3 text-lg">Season {s.season}</h2>
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Bot</th>
                <th className="text-right">Elo</th>
                <th className="text-right">W-L-D</th>
              </tr>
            </thead>
            <tbody>
              {s.top.map((r, i) => (
                <tr key={r.bot}>
                  <td className="num text-muted">{i + 1}</td>
                  <td>
                    <Link className="hover:text-gold" href={`/bots/${r.bot}`}>
                      {r.bot}
                    </Link>
                  </td>
                  <td className="num text-right">{r.rating}</td>
                  <td className="num text-right text-muted">
                    {r.wins}-{r.losses}-{r.draws}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function SeasonsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SeasonsPageContent />
    </Suspense>
  );
}
