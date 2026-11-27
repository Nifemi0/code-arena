import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { notFound } from "next/navigation";
import { FightPicker } from "@/components/FightPicker";
import { MatchList } from "@/components/MatchList";
import { getBot, getBots, getMatches } from "@/lib/arena";
import { gnowebUrl } from "@/lib/config";

async function BotPageContent({ params }: PageProps<"/bots/[name]">) {
  const { name } = await params;
  const [bot, bots, matches] = await Promise.all([
    getBot(name).catch(() => null),
    getBots(),
    getMatches(name, 20),
  ]);
  if (!bot) notFound();
  const others = bots.filter((b) => !b.retired).map((b) => b.name);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{bot.name}</h1>
          <span className="tag">{bot.kind} bot</span>
          <span className="tag">v{bot.version}</span>
          {bot.retired && <span className="tag !border-danger !text-danger">retired</span>}
        </div>
        {bot.description && <p className="mt-3 max-w-2xl text-muted">“{bot.description}”</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ["Elo", bot.rating],
          ["Season", `${bot.seasonWins}-${bot.seasonLosses}-${bot.seasonDraws}`],
          ["All time", `${bot.wins}-${bot.losses}-${bot.draws}`],
          ["Forfeits", bot.forfeits],
        ].map(([k, v]) => (
          <div key={k} className="card p-4">
            <div className="num text-2xl font-bold">{v}</div>
            <div className="text-xs uppercase tracking-wide text-muted">{k}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="card space-y-3 p-5 text-sm">
          <h2 className="text-lg font-semibold">Code</h2>
          <p className="text-muted">Every bot&apos;s source is on-chain. Read it before you challenge it.</p>
          <a className="btn btn-gold" href={gnowebUrl(bot.realm, "$source")} target="_blank" rel="noreferrer">
            Read {bot.name}&apos;s code
          </a>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-2">
            <dt className="text-muted">Realm</dt>
            <dd className="num break-all">{bot.realm}</dd>
            <dt className="text-muted">Owner</dt>
            <dd className="num break-all">{bot.owner || "(genesis)"}</dd>
            <dt className="text-muted">Since block</dt>
            <dd className="num">{bot.registered}</dd>
            {bot.previousVersions && bot.previousVersions.length > 0 && (
              <>
                <dt className="text-muted">Earlier</dt>
                <dd className="space-x-2">
                  {bot.previousVersions.map((r, i) => (
                    <a key={r} className="text-gold hover:underline" href={gnowebUrl(r, "$source")} target="_blank" rel="noreferrer">
                      v{i + 1}
                    </a>
                  ))}
                </dd>
              </>
            )}
          </dl>
        </section>
        {!bot.retired && (
          <section className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Challenge {bot.name}</h2>
            <FightPicker bots={others} initialB={bot.name} />
          </section>
        )}
      </div>

      <section className="card p-5">
        <h2 className="mb-2 text-lg font-semibold">Matches</h2>
        <MatchList matches={matches} />
      </section>
    </div>
  );
}

// The page shell renders at once; chain data streams in.
export default function BotPage(props: PageProps<"/bots/[name]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BotPageContent {...props} />
    </Suspense>
  );
}
