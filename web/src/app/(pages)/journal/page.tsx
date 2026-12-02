import type { Metadata } from "next";
import Link from "next/link";
import { GITHUB_URL } from "@/lib/config";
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
          <a href={`${GITHUB_URL}/blob/main/docs/ROADMAP.md`} className="btn btn-ghost" target="_blank" rel="noreferrer">
            Roadmap<span className="sr-only"> (opens in a new tab)</span>
          </a>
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
              <p className="mt-3 max-w-3xl leading-relaxed text-amber-50/80">{e.summary}</p>

              <h3 className="font-display mt-6 text-lg">What we built</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-amber-50/75">
                {e.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>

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
