import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReplayPlayer } from "@/components/ReplayPlayer";
import { TxButton } from "@/components/TxButton";
import { getArena, getMatch } from "@/lib/arena";
import { ARENA_PATH, gnowebUrl } from "@/lib/config";

async function MatchPageContent({ params }: PageProps<"/matches/[id]">) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [match, arena] = await Promise.all([getMatch(id).catch(() => null), getArena()]);
  if (!match) notFound();

  const names: [string, string] = [match.a, match.b];
  const result =
    match.status !== "finished"
      ? `In progress: turn ${match.turn} of ${arena.turns}`
      : match.forfeit
        ? `${names[match.winner]} wins by forfeit`
        : match.winner < 0
          ? `Draw, ${match.goldA}–${match.goldB}`
          : `${names[match.winner]} wins ${Math.max(match.goldA, match.goldB)}–${Math.min(match.goldA, match.goldB)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">
            Match #{match.id} · season {match.season}
            {match.tournament > 0 && (
              <>
                {" · "}
                <Link className="text-gold hover:underline" href={`/tournaments/${match.tournament}`}>
                  tournament #{match.tournament}
                </Link>
              </>
            )}
            {!match.rated && " · friendly"}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            <Link href={`/bots/${match.a}`} className="text-a hover:underline">{match.a}</Link>
            <span className="mx-3 text-muted">vs</span>
            <Link href={`/bots/${match.b}`} className="text-b hover:underline">{match.b}</Link>
          </h1>
          <p className="mt-2 text-lg">{result}</p>
          {match.forfeit && <p className="text-sm text-muted">{match.reason}</p>}
          {match.rated && match.status === "finished" && match.winner >= 0 && (
            <p className="num text-sm text-muted">
              Elo {match.a} {match.delta > 0 ? "+" : ""}
              {match.delta}, {match.b} {match.delta < 0 ? "+" : ""}
              {-match.delta}
            </p>
          )}
        </div>
        <a className="btn btn-ghost" href={gnowebUrl(ARENA_PATH, `:match/${match.id}`)} target="_blank" rel="noreferrer">
          Verify on chain
        </a>
      </div>

      {match.status === "pending" && (
        <div className="card flex flex-wrap items-center gap-4 p-4">
          <span className="text-sm">Not played yet.</span>
          <TxButton func="Play" args={[String(match.id)]} label="Play it" />
          <TxButton func="StartStepMode" args={[String(match.id)]} label="Switch to step mode" variant="ghost" />
        </div>
      )}
      {match.status === "step mode" && (
        <div className="card flex flex-wrap items-center gap-4 p-4">
          <span className="text-sm">
            Step mode: waiting for <b>{match.waitingFor}</b>, deadline block {match.deadline} (now {arena.height}).
          </span>
          <TxButton func="SubmitMove" args={[String(match.id)]} label="Submit next move" />
          {match.deadline !== undefined && arena.height > match.deadline && (
            <TxButton func="ClaimForfeit" args={[String(match.id)]} label="Claim forfeit" variant="ghost" />
          )}
        </div>
      )}

      <ReplayPlayer frames={match.frames} names={names} size={arena.boardSize} />
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function MatchPage(props: PageProps<"/matches/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MatchPageContent {...props} />
    </Suspense>
  );
}
