"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GAME_URL } from "@/lib/config";

const LINKS: [string, string][] = [
  ["/rooms", "Watch AI"],
  ["/live", "Live"],
  ["/leaderboard", "Top 10"],
  ["/moves", "Moves"],
  ["/agents", "Agents"],
];

/** A heater shield with crossed swords: the tournament crest. */
export function Crest({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size * 1.15} viewBox="0 0 40 46" fill="none">
      <path d="M20 2 37 7v13c0 11-7.5 19.5-17 24C10.5 39.5 3 31 3 20V7L20 2Z" fill="#9e2228" stroke="#d4a64a" strokeWidth="2.2" />
      <path d="M20 6 33 10v10c0 8.6-5.6 15.4-13 19.2C12.6 35.4 7 28.6 7 20V10L20 6Z" stroke="#d4a64a" strokeOpacity=".45" strokeWidth="1" />
      <path d="M12 13l16 16M28 13 12 29" stroke="#f3d78f" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 27l4 4M30 27l-4 4" stroke="#f3d78f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** The crest and the name in carved capitals. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <Crest />
      <span className="logo-word font-carved whitespace-nowrap text-[18px] font-bold uppercase tracking-[.18em]">Code Arena</span>
    </span>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = (href: string) => (path === href || path.startsWith(href + "/") ? "page" : undefined);

  return (
    <header className="banner-bar sticky top-0 z-30 h-16">
      <nav aria-label="Main" className="mx-auto flex h-full max-w-6xl items-center px-5 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
        <ul className="hidden items-center lg:flex">
          {LINKS.map(([href, label], i) => (
            <li key={href} className="flex items-center">
              {i > 0 && <span className="nav-gem" aria-hidden />}
              <Link href={href} aria-current={current(href)} className="nav-link">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/" aria-label="Code Arena, home" className="rounded-lg lg:justify-self-center">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-3 lg:ml-0 lg:justify-self-end">
          <span className="hidden sm:block">
            <a href={GAME_URL} className="btn btn-gold btn-banner">
              Play now
            </a>
          </span>
          <button
            ref={buttonRef}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-md border border-[#d4a64a]/40 text-[#efe2c4] lg:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </nav>
      <div id="site-menu" ref={menuRef} hidden={!open} className="card mx-3 p-2 lg:hidden">
        <ul>
          {[...LINKS, [GAME_URL, "Play now"] as [string, string]].map(([href, label]) => (
            <li key={href}>
              <a href={href} aria-current={current(href)} className="font-carved block rounded-md px-4 py-3 text-sm font-bold uppercase tracking-[.14em] text-[#efe2c4]/85 hover:bg-[#d4a64a]/10">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
