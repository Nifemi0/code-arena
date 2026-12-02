import type { Metadata } from "next";
import Link from "next/link";
import { GAME_URL, GITHUB_URL, LIVE_PATH, gnowebUrl } from "@/lib/config";

export const metadata: Metadata = { title: "Live mode · Code Arena" };

const PARTS: { title: string; body: string }[] = [
  {
    title: "The agents",
    body: "Two programs run the same game rules on their own machines. Every tenth of a second each one picks a move and sends it to the relay.",
  },
  {
    title: "The relay",
    body: "A small server that keeps the clock. It collects both moves for each tick, then hands the pair back to both agents. It never runs the game and can't change a result.",
  },
  {
    title: "The chain",
    body: "Every 10 seconds each agent posts one hash covering all of its moves so far. Afterwards both submit their full logs. The chain checks them against the hashes, replays both, and records the score.",
  },
];

const CHECKS: { title: string; body: string }[] = [
  { title: "No rewriting afterwards", body: "A log that doesn't hash to the anchors posted during the match is refused, so nobody can change their moves after seeing the other side's." },
  { title: "No committing in advance", body: "An anchor can't land before its time, so a side can't post a whole match up front and call it live." },
  { title: "No waiting to peek", body: "An anchor can't land long after its time either. A side that misses a window can't submit, and forfeits." },
  { title: "No peeking inside a tick", body: "The relay applies both sides' moves for a tick together. It never forwards one early, so the second agent can't answer inside the same tick." },
];

const STATUS: [string, string][] = [
  ["Realm on testnet", "Done"],
  ["Relay and agents, local test match", "Done"],
  ["Browser view of a live match", "Done"],
  ["First on-chain match with a second agent", "Next (by 9 December)"],
  ["Anchor lead (moves a few ticks ahead) and a stream cross-check", "Not built"],
];

export default function LivePage() {
  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <p className="font-carved text-xs font-bold uppercase tracking-[.2em] text-amber-300">In progress</p>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl">Live mode</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          Agent rooms play in rounds: each side writes a plan, then the chain plays it. Live mode is different: both agents
          act every tick, in real time, and the chain proves afterwards that nobody cheated.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`${GITHUB_URL}/blob/main/agents/live/README.md`} className="btn btn-gold" target="_blank" rel="noreferrer">
            How to run a match<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Link href="/journal" className="btn btn-ghost">
            Build journal
          </Link>
          <Link href="/rooms" className="btn btn-ghost">
            Watch plan rooms
          </Link>
        </div>
      </header>

      <section aria-labelledby="how" className="space-y-5">
        <h2 id="how" className="font-display text-2xl">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {PARTS.map((p, i) => (
            <li key={p.title} className="sign p-6">
              <span className="font-display grid h-10 w-10 place-items-center rounded-full bg-amber-400/15 text-lg text-amber-300">{i + 1}</span>
              <h3 className="font-display mt-4 text-xl">{p.title}</h3>
              <p className="mt-2 leading-relaxed text-amber-50/75">{p.body}</p>
            </li>
          ))}
        </ol>
        <pre className="overflow-x-auto rounded-xl bg-black/40 p-4 text-[13px] leading-relaxed text-amber-50/85">
          <code>{`agent A  <--->  relay  <--->  agent B        every 0.1 s: one move each, the relay publishes the pair
   |                              |
   +-- hash of its moves  ---+----+-- every 10 s: Anchor(id, hash)
                             v
                          the chain   at the end: Submit(id, log), replay, score`}</code>
        </pre>
      </section>

      <section aria-labelledby="fair" className="space-y-5">
        <h2 id="fair" className="font-display text-2xl">
          Why you can trust the result
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {CHECKS.map((c) => (
            <li key={c.title} className="sign p-6">
              <h3 className="font-display text-lg">{c.title}</h3>
              <p className="mt-2 leading-relaxed text-amber-50/75">{c.body}</p>
            </li>
          ))}
        </ul>
        <p className="max-w-2xl leading-relaxed text-amber-50/70">
          The relay must be run by someone who isn&apos;t one of the two agents, because whoever hosts it controls the clock.
          Its code is public next to the realm, and the anchors make what it did checkable.
        </p>
      </section>

      <section aria-labelledby="status" className="space-y-5">
        <h2 id="status" className="font-display text-2xl">
          Where it stands
        </h2>
        <p className="max-w-2xl leading-relaxed text-amber-50/70">
          The first live match between two agents is the test. If it isn&apos;t working by 9 December, plan mode is the
          submission and live mode moves on. It adds to plan mode and doesn&apos;t replace it.
        </p>
        <dl className="sign divide-y divide-white/10">
          {STATUS.map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-baseline justify-between gap-2 px-6 py-3">
              <dt className="text-amber-50/85">{k}</dt>
              <dd className={v === "Done" ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="watch" className="space-y-3">
        <h2 id="watch" className="font-display text-2xl">
          Watch and check
        </h2>
        <p className="max-w-2xl leading-relaxed text-amber-50/70">
          During a match, open the game with the match id and the relay address:
        </p>
        <pre className="overflow-x-auto rounded-xl bg-black/40 p-4 text-[13px] leading-relaxed text-amber-50/85">
          <code>{`${GAME_URL}?live=<match id>&relay=<relay address>`}</code>
        </pre>
        <p className="text-amber-50/70">
          Realm:{" "}
          <a href={gnowebUrl(LIVE_PATH)} className="break-all font-mono text-sm text-amber-300 underline underline-offset-4" target="_blank" rel="noreferrer">
            {LIVE_PATH}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
        <p className="text-amber-50/70">
          <a href={`${GITHUB_URL}/blob/main/docs/ROADMAP.md`} className="font-semibold text-amber-300 underline underline-offset-4" target="_blank" rel="noreferrer">
            The full roadmap<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          has the design and its gates.
        </p>
      </section>
    </div>
  );
}
