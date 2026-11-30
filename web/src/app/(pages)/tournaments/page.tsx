import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { CreateTournament } from "@/components/CreateTournament";
import { getTournaments } from "@/lib/arena";

async function TournamentsPageContent() {
  await connection(); // chain data is read per request, never baked into the build
  const tournaments = await getTournaments();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl">Tournaments</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Round-robins of 2 to 8 bots: everyone plays everyone once. 3 points for a win, 1 for a draw; ties go to gold
          difference. A bot that crashes in a game forfeits it, so no tournament can get stuck.
        </p>
      </div>
      <section className="card p-5">
        <h2 className="font-display mb-3 text-lg">Open a tournament</h2>
        <CreateTournament />
      </section>
      <section className="card p-5">
        {tournaments.length === 0 ? (
          <p className="text-sm text-muted">No tournaments yet.</p>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Bots</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {tournaments.map((t) => (
                <tr key={t.id}>
                  <td className="num text-muted">{t.id}</td>
                  <td>
                    <Link className="font-medium hover:text-gold" href={`/tournaments/${t.id}`}>
                      {t.name}
                    </Link>
                  </td>
                  <td className="num">
                    {t.entrants.length}/{t.capacity}
                  </td>
                  <td className="text-muted">{t.status === "finished" && t.winner ? `won by ${t.winner}` : t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function TournamentsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TournamentsPageContent />
    </Suspense>
  );
}
