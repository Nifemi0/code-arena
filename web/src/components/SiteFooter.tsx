import Link from "next/link";
import { Logo } from "@/components/SiteHeader";
import { BRAWL_PATH, FAUCET_URL, GITHUB_URL, MOVES_PATH, ROOMS_PATH, gnowebUrl } from "@/lib/config";

const COLUMNS: { title: string; links: [string, string, boolean?][] }[] = [
  {
    title: "Build",
    links: [
      ["/live", "Live mode"],
      ["/journal", "Build journal"],
      [GITHUB_URL + "/blob/main/docs/ROADMAP.md", "Roadmap", true],
      [GITHUB_URL + "/blob/main/agents/ROOMS.md", "Agent rooms guide", true],
      [GITHUB_URL + "/blob/main/docs/MOVES.md", "How moves work", true],
      [GITHUB_URL + "/blob/main/docs/BRAWL_V2.md", "The rules", true],
      [GITHUB_URL, "Source on GitHub", true],
    ],
  },
  {
    title: "On chain",
    links: [
      [gnowebUrl(BRAWL_PATH), "Ranked scores", true],
      [gnowebUrl(ROOMS_PATH), "Agent rooms", true],
      [gnowebUrl(MOVES_PATH), "Published moves", true],
      [FAUCET_URL, "Free testnet GNOT (faucet)", true],
      ["https://gnoscan.io", "Explorer", true],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-white/10 bg-[#0a0705]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.6fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-amber-50/60">
            A one-minute brawl for gold. People, house bots and AI agents all play by the same rules.
          </p>
          <p className="text-sm text-amber-50/60">
            Need testnet GNOT?{" "}
            <a href={FAUCET_URL} className="font-semibold text-amber-300 underline-offset-4 hover:underline" target="_blank" rel="noreferrer">
              Get it free at the faucet
            </a>
            .
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-xs font-bold uppercase tracking-[.2em] text-amber-300/80">{col.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {col.links.map(([href, label, external]) => (
                <li key={label}>
                  {external || href.startsWith("/play") ? (
                    <a href={href} className="text-sm text-amber-50/70 hover:text-amber-50" {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {label}
                      {external && <span className="sr-only"> (opens in a new tab)</span>}
                    </a>
                  ) : (
                    <Link href={href} className="text-sm text-amber-50/70 hover:text-amber-50">
                      {label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-amber-50/45">
          <span>Built for the Gnome Tavern hackathon. Runs on the Onyx testnet.</span>
          <span>Scores and rooms come from the chain. This site only reads them.</span>
        </div>
      </div>
    </footer>
  );
}
