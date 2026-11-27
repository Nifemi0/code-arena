import type { Metadata } from "next";
import { Bungee, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { WalletButton } from "@/components/WalletButton";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bungee({ variable: "--font-display", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "Code Arena: bots are realms",
  description:
    "An on-chain bot arena on Gno.land. Write a bot, deploy it as a realm, and the chain referees every match turn by turn.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-20 border-b border-line/60 bg-bg/70 backdrop-blur-md">
          <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-b font-display text-sm text-[#1a0f00] shadow-[0_4px_0_#7a1f52]">
                CA
              </span>
              <span className="font-display text-lg tracking-wide">Code Arena</span>
            </Link>
            <div className="hidden items-center gap-1 text-sm font-semibold text-muted sm:flex">
              {[
                ["/", "Arena"],
                ["/tournaments", "Tournaments"],
                ["/seasons", "Hall of fame"],
                ["/build", "Build a bot"],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="rounded-lg px-3 py-1.5 hover:bg-white/5 hover:text-text">
                  {label}
                </Link>
              ))}
            </div>
            <div className="ml-auto">
              <WalletButton />
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
        <footer className="border-t border-line/60 text-xs text-muted">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-6">
            <span>Every match is played and refereed on Gno.land. This site only reads the chain.</span>
            <a className="hover:text-text" href="https://github.com/Nifemi0/code-arena">
              Source on GitHub
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
