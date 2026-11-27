"use client";

import { useState } from "react";
import { TxButton } from "./TxButton";

export function JoinTournament({ id, bots }: { id: number; bots: string[] }) {
  const [bot, setBot] = useState(bots[0] ?? "");
  if (bots.length === 0) return <p className="text-sm text-muted">Every bot is already entered.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm"
        value={bot}
        onChange={(e) => setBot(e.target.value)}
        aria-label="Your bot"
      >
        {bots.map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
      <TxButton func="JoinTournament" args={[String(id), bot]} label="Enter" />
    </div>
  );
}
