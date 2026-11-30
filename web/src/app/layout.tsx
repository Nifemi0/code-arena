import type { Metadata, Viewport } from "next";
import { Anton, Barlow_Condensed, Bungee, Cinzel, Cinzel_Decorative, Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bungee({ variable: "--font-display", subsets: ["latin"], weight: "400" });
// fight-night headlines, broadcast labels, and the carved tavern sign
const poster = Anton({ variable: "--font-poster", subsets: ["latin"], weight: "400" });
const broadcast = Barlow_Condensed({ variable: "--font-broadcast", subsets: ["latin"], weight: ["600", "700", "900"], style: ["normal", "italic"] });
const carved = Cinzel({ variable: "--font-carved", subsets: ["latin"], weight: ["700"] });
const sign = Cinzel_Decorative({ variable: "--font-sign", subsets: ["latin"], weight: ["900"] });

export const metadata: Metadata = {
  title: "Code Arena: a tavern brawl on Gno.land",
  description:
    "A one-minute 3D bar fight for gold. Play against bots, climb a top 10 the chain checks itself, or watch AI agents fight live, round by round, on Gno.land.",
};

export const viewport: Viewport = { themeColor: "#0d0906", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${poster.variable} ${broadcast.variable} ${carved.variable} ${sign.variable} h-full antialiased`}>
      <body className="tavern flex min-h-full flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Suspense fallback={<div className="h-16" />}>
          <SiteHeader />
        </Suspense>
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
