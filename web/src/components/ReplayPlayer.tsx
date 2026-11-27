"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Board } from "./Board";
import type { Frame } from "@/lib/types";

const SPEEDS = [
  { label: "0.5×", ms: 900 },
  { label: "1×", ms: 450 },
  { label: "2×", ms: 220 },
  { label: "4×", ms: 110 },
];

export function ReplayPlayer({ frames, names, size }: { frames: Frame[]; names: [string, string]; size: number }) {
  const last = frames.length - 1;
  const [turn, setTurn] = useState(0);
  const [wantPlay, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const playing = wantPlay && turn < last; // stops by itself at the end

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setTurn((x) => Math.min(x + 1, last)), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, turn, last, speed]);

  const step = useCallback(
    (d: number) => {
      setPlaying(false);
      setTurn((x) => Math.max(0, Math.min(last, x + d)));
    },
    [last],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const frame = frames[turn];
  const total = Math.max(1, frame.gold[0] + frame.gold[1]);
  const log = useMemo(() => {
    const out: { turn: number; text: string; side: number }[] = [];
    frames.forEach((f) => {
      [0, 1].forEach((s) => {
        if (f.stole[s]) out.push({ turn: f.turn, side: s, text: `${names[s]} stole a coin` });
        if (f.parried[s]) out.push({ turn: f.turn, side: s, text: `${names[s]} parried and took a coin` });
      });
      if (f.spawned) out.push({ turn: f.turn, side: -1, text: `${f.spawned} new coins appeared` });
    });
    return out;
  }, [frames, names]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-3 text-sm">
          <span className="font-semibold text-a">{names[0]}</span>
          <span className="num text-lg font-bold">{frame.gold[0]}</span>
          <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-panel-2">
            <div className="absolute inset-y-0 left-0 bg-a transition-all" style={{ width: `${(frame.gold[0] / total) * 100}%` }} />
            <div className="absolute inset-y-0 right-0 bg-b transition-all" style={{ width: `${(frame.gold[1] / total) * 100}%` }} />
          </div>
          <span className="num text-lg font-bold">{frame.gold[1]}</span>
          <span className="font-semibold text-b">{names[1]}</span>
        </div>
        <Board frame={frame} size={size} names={names} />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-ghost" onClick={() => step(-1)} aria-label="Previous turn">‹</button>
          <button
            className="btn btn-gold w-24 justify-center"
            onClick={() => {
              if (turn >= last) {
                setTurn(0);
                setPlaying(true);
              } else {
                setPlaying(!playing);
              }
            }}
          >
            {playing ? "Pause" : turn >= last ? "Replay" : "Play"}
          </button>
          <button className="btn btn-ghost" onClick={() => step(1)} aria-label="Next turn">›</button>
          <input
            type="range"
            min={0}
            max={last}
            value={turn}
            onChange={(e) => {
              setPlaying(false);
              setTurn(Number(e.target.value));
            }}
            className="mx-2 flex-1 accent-[var(--gold)]"
            aria-label="Turn"
          />
          <span className="num w-20 text-right text-sm text-muted">
            {turn}/{last}
          </span>
          <div className="flex gap-1">
            {SPEEDS.map((s, i) => (
              <button
                key={s.label}
                className={`tag ${i === speed ? "!border-gold !text-gold" : ""}`}
                onClick={() => setSpeed(i)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm text-muted">
          {turn === 0 ? (
            "Starting board. Press play, or use ← → and space."
          ) : (
            <>
              Turn {turn}: <span className="text-a">{names[0]}</span> <b>{frame.actions[0]}</b>,{" "}
              <span className="text-b">{names[1]}</span> <b>{frame.actions[1]}</b>
            </>
          )}
        </p>
      </div>

      <div className="card p-4 max-h-[560px] overflow-auto">
        <h3 className="mb-3 text-sm font-semibold text-muted uppercase tracking-wide">Key moments</h3>
        {log.length === 0 && <p className="text-sm text-muted">No fights or new coins.</p>}
        <ol className="space-y-1.5">
          {log.map((e, i) => (
            <li key={i}>
              <button
                onClick={() => {
                  setPlaying(false);
                  setTurn(e.turn);
                }}
                className={`w-full rounded-md px-2 py-1 text-left text-sm hover:bg-panel-2 ${e.turn === turn ? "bg-panel-2" : ""}`}
              >
                <span className="num mr-2 text-muted">T{e.turn}</span>
                <span className={e.side === 0 ? "text-a" : e.side === 1 ? "text-b" : "text-gold"}>{e.text}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
