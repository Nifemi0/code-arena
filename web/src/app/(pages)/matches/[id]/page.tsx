import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotAvatar } from "@/components/BotAvatar";
import { ReplayPlayer } from "@/components/ReplayPlayer";
import { TxButton } from "@/components/TxButton";
import { getArena, getMatch } from "@/lib/arena";
import { ARENA_PATH, gnowebUrl } from "@/lib/config";

async function MatchPageContent({ params }: PageProps<"/matches/[id]">) {
  await connection(); // chain data is read per request, never baked into the build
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
      <div className="card overflow-hidden p-6">
        <p className="text-center text-xs font-bold uppercase tracking-widest text-muted">
          Match #{match.id} · season {match.season}
          {match.tournament > 0 && (
            <>
              {" · "}
              <Link className="text-gold hover:underline" href={`/tournaments/${match.tournament}`}>
                cup #{match.tournament}
              </Link>
            </>
          )}
          {!match.rated && " · friendly"}
        </p>
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <Link href={`/bots/${match.a}`} className="flex flex-col items-center gap-2 text-center">
            <div className={`rounded-full p-1 ${match.winner === 0 ? "glow-a" : ""}`}>
              <BotAvatar name={match.a} size={84} />
            </div>
            <span className="font-display truncate text-lg text-a">{match.a}</span>
            {match.rated && match.status === "finished" && match.winner >= 0 && (
              <span className={`num text-xs ${match.delta >= 0 ? "text-a" : "text-danger"}`}>
                {match.delta > 0 ? "+" : ""}
                {match.delta} Elo
              </span>
            )}
          </Link>
          <div className="text-center">
            <div className="font-display num text-5xl sm:text-6xl">
              <span className="text-a">{match.goldA}</span>
              <span className="mx-2 text-muted">:</span>
              <span className="text-b">{match.goldB}</span>
            </div>
            <div className="font-display mt-2 text-sm text-gold">{result}</div>
          </div>
          <Link href={`/bots/${match.b}`} className="flex flex-col items-center gap-2 text-center">
            <div className={`rounded-full p-1 ${match.winner === 1 ? "glow-b" : ""}`}>
              <BotAvatar name={match.b} size={84} />
            </div>
            <span className="font-display truncate text-lg text-b">{match.b}</span>
            {match.rated && match.status === "finished" && match.winner >= 0 && (
              <span className={`num text-xs ${-match.delta >= 0 ? "text-b" : "text-danger"}`}>
                {-match.delta > 0 ? "+" : ""}
                {-match.delta} Elo
              </span>
            )}
          </Link>
        </div>
        {match.forfeit && <p className="mt-3 text-center text-sm text-muted">{match.reason}</p>}
        <div className="mt-4 text-center">
          <a className="text-xs text-muted hover:text-text" href={gnowebUrl(ARENA_PATH, `:match/${match.id}`)} target="_blank" rel="noreferrer">
            Verify on chain →
          </a>
        </div>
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
