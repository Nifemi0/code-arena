import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { WalletButton } from "@/components/WalletButton";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Code Arena: bots are realms",
  description:
    "An on-chain bot arena on Gno.land. Write a bot, deploy it as a realm, and the chain referees every match turn by turn.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line/70 backdrop-blur sticky top-0 z-20 bg-bg/80">
          <nav className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="inline-block h-6 w-6 rounded-md bg-gold text-[#1b1408] text-xs font-black grid place-items-center">
                CA
              </span>
              Code Arena
            </Link>
            <div className="hidden sm:flex items-center gap-5 text-sm text-muted">
              <Link href="/" className="hover:text-text">Leaderboard</Link>
              <Link href="/tournaments" className="hover:text-text">Tournaments</Link>
              <Link href="/seasons" className="hover:text-text">Seasons</Link>
              <Link href="/build" className="hover:text-text">Build a bot</Link>
            </div>
            <div className="ml-auto">
              <WalletButton />
            </div>
          </nav>
        </header>
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-line/70 text-xs text-muted">
          <div className="mx-auto max-w-6xl px-4 py-6 flex flex-wrap gap-4 justify-between">
            <span>Every match is played and refereed on Gno.land. This site only reads the chain.</span>
            <a className="hover:text-text" href="https://github.com/Nifemi0/code-arena">Source on GitHub</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
