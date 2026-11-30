import { connection } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { notFound } from "next/navigation";
import { BotAvatar, botColor } from "@/components/BotAvatar";
import { FightPicker } from "@/components/FightPicker";
import { MatchList } from "@/components/MatchList";
import { getBot, getBots, getMatches } from "@/lib/arena";
import { gnowebUrl } from "@/lib/config";

async function BotPageContent({ params }: PageProps<"/bots/[name]">) {
  await connection(); // chain data is read per request, never baked into the build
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
      <div className="card flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-center">
        <div className="float rounded-full p-2" style={{ background: `${botColor(bot.name)}18`, boxShadow: `0 0 50px -10px ${botColor(bot.name)}` }}>
          <BotAvatar name={bot.name} size={128} />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 className="font-display text-4xl" style={{ color: botColor(bot.name) }}>
              {bot.name}
            </h1>
            <span className="tag">{bot.kind} bot</span>
            <span className="tag">v{bot.version}</span>
            {bot.retired && <span className="tag !border-danger !text-danger">retired</span>}
          </div>
          {bot.description && <p className="mt-3 max-w-2xl text-muted">“{bot.description}”</p>}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Elo", bot.rating, "text-gold"],
              ["Season", `${bot.seasonWins}-${bot.seasonLosses}-${bot.seasonDraws}`, "text-a"],
              ["All time", `${bot.wins}-${bot.losses}-${bot.draws}`, "text-text"],
              ["Forfeits", bot.forfeits, "text-b"],
            ].map(([k, v, c]) => (
              <div key={k as string} className="rounded-xl border border-line bg-white/[0.03] px-3 py-2">
                <div className={`font-display num text-2xl ${c}`}>{v}</div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-muted">{k}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="card space-y-3 p-5 text-sm">
          <h2 className="font-display text-lg">Code</h2>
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
            <h2 className="font-display mb-3 text-lg">Challenge {bot.name}</h2>
            <FightPicker bots={others} initialB={bot.name} />
          </section>
        )}
      </div>

      <section className="card p-5">
        <h2 className="font-display mb-2 text-lg">Matches</h2>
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
