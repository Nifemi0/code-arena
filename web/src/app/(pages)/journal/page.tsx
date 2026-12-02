import type { Metadata } from "next";
import Link from "next/link";
import { JOURNAL, WAYS_OF_WORKING } from "@/lib/journal";

export const metadata: Metadata = { title: "Build journal · Code Arena" };

export default function JournalPage() {
  return (
    <div className="space-y-14">
      <header className="max-w-2xl">
        <h1 className="font-display text-4xl sm:text-5xl">Build journal</h1>
        <p className="mt-4 text-lg leading-relaxed text-amber-50/75">
          How Code Arena was built, what went wrong along the way, and how we fixed it. Newest first. It&apos;s updated as we go.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/live" className="btn btn-gold">
            Live mode
          </Link>
          <Link href="/roadmap" className="btn btn-ghost">
            Roadmap
          </Link>
        </div>
      </header>

      <section aria-labelledby="ways" className="space-y-5">
        <h2 id="ways" className="font-display text-2xl">
          How we keep pushing
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {WAYS_OF_WORKING.map((w) => (
            <li key={w.title} className="sign p-5">
              <h3 className="font-display text-lg">{w.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-amber-50/75">{w.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <ol className="space-y-8">
        {JOURNAL.map((e) => (
          <li key={e.id} id={e.id}>
            <article className="sign p-6 sm:p-8">
              <p className="font-carved text-xs font-bold uppercase tracking-[.2em] text-amber-300">{e.when}</p>
              <h2 className="font-display mt-2 text-2xl sm:text-3xl">{e.title}</h2>
              <p className="mt-3 max-w-3xl text-lg leading-relaxed text-amber-50/85">{e.summary}</p>

              <div className="mt-5 max-w-3xl space-y-4 leading-relaxed text-amber-50/75">
                {e.story.map((para) => (
                  <p key={para.slice(0, 40)}>{para}</p>
                ))}
              </div>

              <h3 className="font-display mt-6 text-lg">What we built</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-amber-50/75">
                {e.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>

              {e.tables?.map((t) => (
                <div key={t.title} className="mt-6">
                  <h3 className="font-display text-lg">{t.title}</h3>
                  <div className="mt-2 overflow-x-auto rounded-xl bg-black/30">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-white/10 text-amber-300">
                          {t.head.map((h, i) => (
                            <th key={i} scope="col" className="px-4 py-2.5 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="text-amber-50/80">
                        {t.rows.map((r, i) => (
                          <tr key={i} className="border-b border-white/5 last:border-0">
                            {r.map((c, j) => (
                              <td key={j} className={j === 0 ? "px-4 py-2.5 font-semibold" : "px-4 py-2.5"}>
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {t.note && <p className="mt-2 text-sm text-amber-50/60">{t.note}</p>}
                </div>
              ))}

              <h3 className="font-display mt-6 text-lg">What went wrong, and the fix</h3>
              <dl className="mt-2 space-y-4">
                {e.problems.map((p) => (
                  <div key={p.issue} className="rounded-xl bg-black/30 p-4">
                    <dt className="text-amber-50/90">{p.issue}</dt>
                    <dd className="mt-1.5 text-amber-50/70">
                      <span className="font-semibold text-emerald-300">Fix: </span>
                      {p.fix}
                    </dd>
                  </div>
                ))}
              </dl>

              <p className="mt-6 max-w-3xl border-l-2 border-amber-400/60 pl-4 leading-relaxed text-amber-50/80">
                <span className="font-semibold text-amber-300">What we learned: </span>
                {e.learned}
              </p>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
