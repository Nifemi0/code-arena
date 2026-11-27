"use client";

import { useState } from "react";
import { TxButton } from "./TxButton";

export function FightPicker({ bots, initialB = "" }: { bots: string[]; initialB?: string }) {
  const [a, setA] = useState(bots.find((b) => b !== initialB) ?? "");
  const [b, setB] = useState(initialB || bots.find((x) => x !== a) || "");
  const select = "rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select className={`${select} text-a`} value={a} onChange={(e) => setA(e.target.value)} aria-label="Bot A">
        {bots.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <span className="text-muted">vs</span>
      <select className={`${select} text-b`} value={b} onChange={(e) => setB(e.target.value)} aria-label="Bot B">
        {bots.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      {a && b && a !== b ? (
        <TxButton func="Fight" args={[a, b]} label="Fight" />
      ) : (
        <span className="text-sm text-muted">Pick two different bots</span>
      )}
    </div>
  );
}
