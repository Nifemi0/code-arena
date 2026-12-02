"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BRAWL_PATH, CHAIN_ID, GAME_URL, RPC_URL } from "@/lib/config";
import { callRealm, hasAdena } from "@/lib/wallet";

// A ranked run is a fight against the Hard bot. The chain replays it from the
// recorded inputs before it counts, which takes roughly 200-300M gas, so ask
// for 500M (unused gas is not charged).
const GAS = { wanted: 500000000, fee: 1000000 };
const HARD_BOT = "3";
const CLASSES = ["Hunter", "Brawler", "Coward", "Trickster", "Reader"];

/** Quotes a value for a shell: the inputs contain $, ! and quote characters. */
const shq = (x: string) => "'" + x.replace(/'/g, "'\\''") + "'";

type Run = { seed: number; cls: number; gold: number; oppGold: number; inputs: string };

/** Reads the run the game page put in the address after the #. */
function readRun(): Run | null {
  const p = new URLSearchParams(location.hash.slice(1));
  const seed = Number(p.get("seed")), cls = Number(p.get("class")), gold = Number(p.get("gold")), oppGold = Number(p.get("oppGold"));
  const inputs = p.get("inputs") ?? "";
  if (!Number.isInteger(seed) || seed < 0 || seed >= 2 ** 31) return null;
  if (!Number.isInteger(cls) || cls < 0 || cls > 4) return null;
  if (!Number.isInteger(gold) || gold <= 0 || !Number.isInteger(oppGold) || oppGold < 0) return null;
  if (inputs.length === 0 || inputs.length > 600) return null;
  return { seed, cls, gold, oppGold, inputs };
}

export function SubmitRun() {
  const [run, setRun] = useState<Run | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [showCli, setShowCli] = useState(false);

  useEffect(() => {
    setRun(readRun());
    try {
      setName(localStorage.getItem("ca-name") ?? "");
    } catch {}
  }, []);

  if (run === undefined) return <p className="text-amber-50/60">Reading your run…</p>;
  if (run === null)
    return (
      <div className="sign p-8">
        <p className="font-display text-2xl">No run to post.</p>
        <p className="mt-2 text-amber-50/70">Play a ranked run (a fight against the Hard bot) and press Post to the Top 10 on the result screen.</p>
        <a href={GAME_URL} className="btn btn-gold mt-6">
          Play a ranked run
        </a>
      </div>
    );

  const clean = name.trim();
  const nameOk = clean.length <= 20 && !/[|\[\]<>"\\\u0000-\u001f]/.test(clean);
  const args = [HARD_BOT, String(run.seed), String(run.cls), clean, run.inputs, String(run.gold), String(run.oppGold)];

  async function post() {
    if (!run) return;
    if (!hasAdena()) {
      setShowCli(true);
      setMsg("No Adena wallet found in this browser. Use the gnokey command below, or install Adena from adena.app.");
      setState("error");
      return;
    }
    setState("busy");
    setMsg("");
    try {
      try {
        localStorage.setItem("ca-name", clean);
      } catch {}
      const res = await callRealm(BRAWL_PATH, "Submit", args, GAS);
      setState("done");
      setMsg(`Posted in block ${res.height}. If it made the top 10 it shows on the board in a few seconds.`);
    } catch (e) {
      setState("error");
      setMsg((e as Error).message);
    }
  }

  return (
    <div className="sign space-y-5 p-6 sm:p-8">
      <div>
        <p className="text-sm uppercase tracking-wider text-amber-50/55">Your ranked run</p>
        <p className="font-display mt-1 text-3xl text-amber-300">
          {run.gold} <span className="text-amber-50/50">vs</span> {run.oppGold}
        </p>
        <p className="mt-1 text-amber-50/70">
          {CLASSES[run.cls]} against the Hard bot, arena seed {run.seed}. {run.inputs.length} inputs recorded.
        </p>
      </div>

      <p className="max-w-2xl leading-relaxed text-amber-50/75">
        The chain replays your recorded inputs before the score counts, so a score that doesn&apos;t match is refused. You keep one
        place on the board, and a new score has to beat your own best. Posting is a wallet transaction signed by you.
      </p>

      <div>
        <label htmlFor="name" className="block text-sm text-amber-50/70">
          Name on the board (up to 20 characters, optional)
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          autoComplete="nickname"
          className="mt-1 w-full max-w-sm rounded-md border border-[#d4a64a]/40 bg-black/30 px-3 py-2.5 text-[#efe2c4] outline-none focus:border-[#d4a64a]"
        />
        {!nameOk && <p className="mt-1 text-sm text-red-300">Letters, numbers and spaces only.</p>}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button className="btn btn-gold" disabled={!nameOk || state === "busy" || state === "done"} onClick={post}>
          {state === "busy" ? "Waiting for wallet…" : state === "done" ? "Posted" : "Post with Adena"}
        </button>
        <button className="text-sm text-amber-50/60 underline-offset-4 hover:underline" onClick={() => setShowCli((s) => !s)}>
          {showCli ? "Hide the gnokey command" : "Use gnokey instead"}
        </button>
        <Link href="/leaderboard" className="text-sm font-semibold text-amber-300 underline underline-offset-4">
          See the Top 10
        </Link>
      </div>
      {msg && (
        <p role="status" className={`text-sm ${state === "error" ? "text-red-300" : "text-emerald-300"}`}>
          {msg}
        </p>
      )}
      {showCli && (
        <code className="block overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-black/40 p-3 text-xs text-amber-50/80">
          {`gnokey maketx call -pkgpath ${BRAWL_PATH} -func Submit ${args.map((a) => "-args " + shq(a)).join(" ")} -gas-fee ${GAS.fee}ugnot -gas-wanted ${GAS.wanted} -max-deposit 10000000ugnot -broadcast -chainid ${CHAIN_ID} -remote ${RPC_URL} <your-key>`}
        </code>
      )}
    </div>
  );
}
