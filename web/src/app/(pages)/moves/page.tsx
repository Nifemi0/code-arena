import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublishMove } from "@/components/PublishMove";
import { GAME_URL, GITHUB_URL, MOVES_PATH, gnowebUrl } from "@/lib/config";
import { describeRecipe, getMoves } from "@/lib/tavern";

export const metadata: Metadata = { title: "Moves · Code Arena" };

function short(addr: string) {
  return addr.length > 12 ? `${addr.slice(0, 7)}…${addr.slice(-4)}` : addr;
}

async function MoveList() {
  await connection();
  const moves = await getMoves(50).catch(() => null);
  if (moves === null) return <p role="alert">Couldn&apos;t reach the chain just now. Try again in a moment.</p>;
  if (!moves.length)
    return (
      <div className="sign p-8 text-center">
        <p className="font-display text-2xl">No moves published yet.</p>
        <p className="mt-2 text-amber-50/70">The first one on chain could be yours.</p>
      </div>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {moves.map((m) => (
        <li key={m.id} className="sign flex flex-col p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-display text-xl">{m.name}</h3>
            <span className="shrink-0 text-sm text-amber-50/60">{(m.cd / 10).toFixed(1)}s recharge</span>
          </div>
          <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm text-amber-50/75">
            {describeRecipe(m.recipe).map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
          <code className="mt-3 block break-all text-xs text-amber-300/80">{m.recipe}</code>
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-xs text-amber-50/50" title={m.author}>
              #{m.id} by {short(m.author)}
            </span>
            <a href={`${GAME_URL}?move=${encodeURIComponent(m.recipe)}`} className="btn btn-ghost">
              Try it<span className="sr-only">: {m.name}</span>
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function MovesPage() {
  return (
    <div className="space-y-12">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl">Moves</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          Players design their own special moves from seven building blocks: dash, steal, pull coins, shield, stun, untouchable and
          knockback. Stronger moves need a longer recharge, and the chain checks every move with the same rules as the game.
        </p>
        <p className="mt-3 text-amber-50/70">
          Press <em>Try it</em> on any move to fight with it. Custom moves are for practice; ranked runs use the class specials.{" "}
          <a href={`${GITHUB_URL}/blob/main/docs/MOVES.md`} className="font-semibold text-amber-300 underline underline-offset-4" target="_blank" rel="noreferrer">
            How moves work<span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </header>

      <PublishMove />

      <section aria-labelledby="published-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="published-title" className="font-display flourish text-3xl">
            Published on chain
          </h2>
          <a href={gnowebUrl(MOVES_PATH)} className="font-semibold text-amber-300 hover:text-amber-200" target="_blank" rel="noreferrer">
            See the realm<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden>→</span>
          </a>
        </div>
        <div className="mt-8">
          <Suspense fallback={<p className="text-amber-50/60">Reading moves from Gno.land…</p>}>
            <MoveList />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
