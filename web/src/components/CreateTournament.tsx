"use client";

import { useState } from "react";
import { TxButton } from "./TxButton";

export function CreateTournament() {
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState(8);
  const valid = name.trim().length >= 3 && name.trim().length <= 48;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        className="w-64 rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm"
        placeholder="Tournament name"
        value={name}
        maxLength={48}
        onChange={(e) => setName(e.target.value)}
      />
      <select
        className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm"
        value={capacity}
        onChange={(e) => setCapacity(Number(e.target.value))}
        aria-label="Capacity"
      >
        {[2, 3, 4, 5, 6, 7, 8].map((n) => (
          <option key={n} value={n}>
            {n} bots
          </option>
        ))}
      </select>
      {valid ? (
        <TxButton func="CreateTournament" args={[name.trim(), String(capacity)]} label="Open it" />
      ) : (
        <span className="text-sm text-muted">Name: 3 to 48 characters</span>
      )}
    </div>
  );
}
