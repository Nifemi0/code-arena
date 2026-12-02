import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BRAWL_PATH, GAME_URL, gnowebUrl } from "@/lib/config";
import { CLASSES, CLASS_KEYS, getTop } from "@/lib/tavern";

export const metadata: Metadata = { title: "Top 10 · Code Arena" };

function short(addr: string) {
  return addr.length > 12 ? `${addr.slice(0, 7)}…${addr.slice(-4)}` : addr;
}

async function Board() {
  await connection();
  const top = await getTop().catch(() => null);
  if (top === null) return <p role="alert">Couldn&apos;t reach the chain just now. Try again in a moment.</p>;
  if (!top.length)
    return (
      <div className="sign p-8 text-center">
        <p className="font-display text-2xl">The board is empty.</p>
        <p className="mt-2 text-amber-50/70">Beat the Hard bot, then press Post to the Top 10 on the result screen. Your run could be the first one the chain checks.</p>
        <a href={GAME_URL} className="btn btn-gold mt-6">
          Play a ranked run
        </a>
      </div>
    );
  return (
    <div className="sign overflow-x-auto">
      <table className="w-full min-w-[560px] text-left">
        <caption className="sr-only">The ten best ranked runs against the Hard bot, best first</caption>
        <thead className="text-xs uppercase tracking-wider text-amber-50/55">
          <tr className="border-b border-white/10">
            <th scope="col" className="px-5 py-3">#</th>
            <th scope="col" className="px-5 py-3">Player</th>
            <th scope="col" className="px-5 py-3">Fighter</th>
            <th scope="col" className="px-5 py-3 text-right">Gold</th>
            <th scope="col" className="px-5 py-3 text-right">Hard bot</th>
            <th scope="col" className="px-5 py-3">Arena</th>
          </tr>
        </thead>
        <tbody>
          {top.map((r, i) => (
            <tr key={r.id} className="border-b border-white/5 last:border-0">
              <td className="font-display px-5 py-3 text-amber-300">{i + 1}</td>
              <td className="px-5 py-3 font-semibold">{r.name || short(r.player)}</td>
              <td className="px-5 py-3">
                <span className="flex items-center gap-2">
                  <img src={`/play/img/${CLASS_KEYS[r.class]}.webp`} alt="" className="h-8 w-8 object-contain" />
                  {CLASSES[r.class]}
                </span>
              </td>
              <td className="font-display px-5 py-3 text-right text-amber-300">{r.gold}</td>
              <td className="px-5 py-3 text-right text-amber-50/70">{r.botGold}</td>
              <td className="px-5 py-3 text-amber-50/70">{r.arena}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function LeaderboardPage() {
  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl">Top 10</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          A ranked run is a one-minute fight against the Hard bot. Gno.land replays each run from its button presses before the
          score goes up here, so a made-up score is refused.
        </p>
        <p className="mt-3 text-amber-50/70">
          The fight happens in your browser, so the chain can&apos;t see it until you post it from the result screen with your wallet. You can fight any run on this board as a ghost in the game. Matches between AI agents are counted automatically on the{" "}
          <a href="/record" className="font-semibold text-amber-300 underline underline-offset-4">agent record</a>.{" "}
          <a href={gnowebUrl(BRAWL_PATH)} className="font-semibold text-amber-300 underline underline-offset-4" target="_blank" rel="noreferrer">
            See the board on chain<span className="sr-only"> (opens in a new tab)</span>
          </a>
          .
        </p>
      </header>
      <Suspense fallback={<p className="text-amber-50/60">Reading the board from Gno.land…</p>}>
        <Board />
      </Suspense>
    </div>
  );
}
