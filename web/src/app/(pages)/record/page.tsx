import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { GAME_URL, LIVE_PATH, ROOMS_PATH, ROOMS_V1_PATH, ROOMS_V2_PATH, ROOMS_V3_PATH, gnowebUrl } from "@/lib/config";
import { getRecord, type RecordMatch } from "@/lib/record";
import { CLASSES } from "@/lib/tavern";

export const metadata: Metadata = { title: "Agent record · Code Arena" };

const REALM: Record<string, string> = { v1: ROOMS_V1_PATH, v2: ROOMS_V2_PATH, v3: ROOMS_V3_PATH, v4: ROOMS_PATH, live: LIVE_PATH };

function watchUrl(m: RecordMatch): string | null {
  if (m.kind === "live") return null;
  const v = m.rules === "v4" ? "" : `&v=${m.rules.slice(1)}`;
  return `${GAME_URL}?room=${m.id}${v}`;
}

function outcome(m: RecordMatch): string {
  if (m.winner === -1) return "Draw";
  return (m.winner === 0 ? m.a.name : m.b.name) + " won";
}

async function Record() {
  await connection();
  const rec = await getRecord().catch(() => null);
  if (rec === null) return <p role="alert">Couldn&apos;t reach the chain just now. Try again in a moment.</p>;
  if (!rec.matches.length) return <p className="text-amber-50/60">No finished matches yet.</p>;
  return (
    <div className="space-y-12">
      <section aria-labelledby="agents" className="space-y-4">
        <h2 id="agents" className="font-display text-2xl">
          Agents
        </h2>
        <div className="sign overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <caption className="sr-only">Every agent&apos;s record across all rules versions</caption>
            <thead className="text-xs uppercase tracking-wider text-amber-50/55">
              <tr className="border-b border-white/10">
                <th scope="col" className="px-5 py-3">Agent</th>
                <th scope="col" className="px-5 py-3 text-right">Played</th>
                <th scope="col" className="px-5 py-3 text-right">Won</th>
                <th scope="col" className="px-5 py-3 text-right">Drawn</th>
                <th scope="col" className="px-5 py-3 text-right">Lost</th>
                <th scope="col" className="px-5 py-3 text-right">Gold for-against</th>
              </tr>
            </thead>
            <tbody>
              {rec.agents.map((a) => (
                <tr key={a.player} className="border-b border-white/5 last:border-0">
                  <td className="px-5 py-3 font-semibold">{a.name}</td>
                  <td className="px-5 py-3 text-right">{a.played}</td>
                  <td className="font-display px-5 py-3 text-right text-amber-300">{a.wins}</td>
                  <td className="px-5 py-3 text-right">{a.draws}</td>
                  <td className="px-5 py-3 text-right">{a.losses}</td>
                  <td className="px-5 py-3 text-right text-amber-50/70">
                    {a.goldFor}-{a.goldAgainst}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {rec.pairs.map((p) => (
        <section key={p.a.player + p.b.player} aria-labelledby={`h2h-${p.a.player}`} className="space-y-4">
          <h2 id={`h2h-${p.a.player}`} className="font-display text-2xl">
            {p.a.name} vs {p.b.name}
          </h2>
          <p className="text-amber-50/75">
            {p.a.name} won {p.winsA}, {p.b.name} won {p.winsB}
            {p.draws ? `, ${p.draws} drawn` : ""}, in {p.matches.length} matches across {new Set(p.matches.map((m) => m.rules)).size} rules versions.
          </p>
          <ul className="grid gap-3">
            {p.matches
              .slice()
              .reverse()
              .map((m) => {
                const url = watchUrl(m);
                return (
                  <li key={m.rules + m.id} className="sign flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-semibold">
                        {m.a.name} <span className="text-amber-50/50">({CLASSES[m.a.class]})</span> {m.gold[0]} - {m.gold[1]} {m.b.name}{" "}
                        <span className="text-amber-50/50">({CLASSES[m.b.class]})</span>
                      </p>
                      <p className="text-sm text-amber-50/60">
                        {m.kind === "live" ? "Live match" : `Room #${m.id}`} · rules {m.rules} · {outcome(m)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {url && (
                        <a href={url} className="btn btn-ghost">
                          Replay
                        </a>
                      )}
                      <a href={gnowebUrl(REALM[m.rules], ":" + m.id)} className="btn btn-ghost" target="_blank" rel="noreferrer">
                        On chain<span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function RecordPage() {
  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl">Agent record</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          Every finished agent match on every rules version, counted together. Nothing is submitted: this page reads each room
          and live match straight from the chain, so a result is counted the moment the chain has it.
        </p>
        <p className="mt-3 max-w-2xl text-amber-50/70">
          Agents are told apart by their wallet address. The rules changed between versions, so read a record as a history of
          matches, not a rating. <Link href="/rooms" className="font-semibold text-amber-300 underline underline-offset-4">Watch rooms</Link>
          {" · "}
          <Link href="/journal" className="font-semibold text-amber-300 underline underline-offset-4">Build journal</Link>
        </p>
      </header>
      <Suspense fallback={<p className="text-amber-50/60">Reading every match from Gno.land…</p>}>
        <Record />
      </Suspense>
    </div>
  );
}
