"use client";

import { useState } from "react";
import { BotAvatar } from "./BotAvatar";
import { TxButton } from "./TxButton";

// A VS screen: pick two bots, they face off, one big FIGHT button.
export function FightPicker({ bots, initialB = "" }: { bots: string[]; initialB?: string }) {
  const [a, setA] = useState(bots.find((b) => b !== initialB) ?? "");
  const [b, setB] = useState(initialB || bots.find((x) => x !== a) || "");
  const select =
    "w-full max-w-[11rem] rounded-xl border border-line bg-bg-2 px-3 py-2 text-center font-display text-sm outline-none focus:border-violet";

  const side = (name: string, set: (v: string) => void, color: string, glow: string, label: string) => (
    <div className="flex flex-1 flex-col items-center gap-3">
      <div className={`rounded-full p-1 ${glow}`} style={{ background: `${color}14` }}>
        <BotAvatar name={name || "?"} size={96} />
      </div>
      <select className={select} style={{ color }} value={name} onChange={(e) => set(e.target.value)} aria-label={label}>
        {bots.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full items-center gap-2 sm:gap-6">
        {side(a, setA, "var(--a)", "glow-a", "Bot A")}
        <div className="font-display text-shine shrink-0 text-4xl sm:text-5xl">VS</div>
        {side(b, setB, "var(--b)", "glow-b", "Bot B")}
      </div>
      {a && b && a !== b ? (
        <TxButton func="Fight" args={[a, b]} label="FIGHT!" size="xl" />
      ) : (
        <span className="text-sm text-muted">Pick two different bots</span>
      )}
    </div>
  );
}
