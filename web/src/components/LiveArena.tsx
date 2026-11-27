"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Board } from "./Board";
import { BotAvatar } from "./BotAvatar";
import type { Frame } from "@/lib/types";

// Loops a real match from the chain on the home page: plays it through,
// holds on the final board, then starts again.
export function LiveArena({ id, frames, names, size }: { id: number; frames: Frame[]; names: [string, string]; size: number }) {
  const [turn, setTurn] = useState(0);
  const last = frames.length - 1;

  useEffect(() => {
    const t = setTimeout(() => setTurn((x) => (x >= last ? 0 : x + 1)), turn >= last ? 2600 : 260);
    return () => clearTimeout(t);
  }, [turn, last]);

  const f = frames[turn];
  return (
    <div className="card glow-gold relative overflow-hidden p-4">
      <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-widest">
        <span className="flex items-center gap-2 text-b">
          <span className="live-dot" /> {id ? `Replay · match #${id}` : "Waiting for the first fight"}
        </span>
        <span className="num text-muted">
          turn {f.turn}/{last}
        </span>
      </div>
      <div className="mb-3 flex items-center gap-3">
        <BotAvatar name={names[0]} size={34} />
        <span className="font-display truncate text-a">{names[0]}</span>
        <span className="font-display ml-auto text-2xl num">
          <span className="text-a">{f.gold[0]}</span>
          <span className="mx-2 text-muted">:</span>
          <span className="text-b">{f.gold[1]}</span>
        </span>
        <span className="font-display ml-auto truncate text-right text-b">{names[1]}</span>
        <BotAvatar name={names[1]} size={34} />
      </div>
      <Board frame={f} size={size} names={names} />
      {id ? (
        <Link href={`/matches/${id}`} className="btn btn-ghost mt-3 w-full">
          Watch the full replay
        </Link>
      ) : (
        <a href="#fight" className="btn btn-ghost mt-3 w-full">
          Start the first fight
        </a>
      )}
    </div>
  );
}
