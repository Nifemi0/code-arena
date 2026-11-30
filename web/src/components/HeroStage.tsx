"use client";

import { useEffect, useRef } from "react";
import { GAME_URL } from "@/lib/config";

// The live game behind the landing page header. A still of the arena shows
// first; the game fades in once it has drawn the arena (it posts a message).
export function HeroStage() {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.codeArena === "attract-ready") frame.current?.classList.add("ready");
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
  return (
    <div className="hero-stage" aria-hidden>
      <img src="/landing/hero.webp" alt="" />
      <iframe ref={frame} src={`${GAME_URL}?attract=1`} title="Bots brawling in the tavern" tabIndex={-1} loading="eager" />
    </div>
  );
}
