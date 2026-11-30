"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkRecipe } from "@/app/(pages)/moves/actions";
import { FAUCET_URL, GAME_URL, MOVES_PATH } from "@/lib/config";
import { callRealm, gnokeyCommand, hasAdena } from "@/lib/wallet";

// Publishing a move costs about 0.55M gas (1.06M for the very first one), so
// 10M is plenty. Unused gas is not charged.
const GAS = { wanted: 10000000, fee: 20000 };

export function PublishMove() {
  const router = useRouter();
  const [recipe, setRecipe] = useState("");
  const [check, setCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [state, setState] = useState<"idle" | "checking" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [showCli, setShowCli] = useState(false);

  // The game's Moves panel links here as /moves?recipe=...
  useEffect(() => {
    const r = new URLSearchParams(location.search).get("recipe");
    if (r) setRecipe(r);
  }, []);

  useEffect(() => {
    setCheck(null);
    if (!recipe.trim()) {
      setState("idle");
      return;
    }
    let stale = false;
    setState("checking");
    const t = setTimeout(async () => {
      const res = await checkRecipe(recipe.trim());
      if (stale) return;
      setState("idle");
      if (res.startsWith("ok ")) setCheck({ ok: true, text: `Valid. Its effects need a recharge of at least ${(Number(res.slice(3)) / 10).toFixed(1)}s.` });
      else {
        const why = res
          .replace(/^recipe: /, "")
          .replace(/a cooldown of at least (\d+)/, (_, n) => `a recharge of at least ${(Number(n) / 10).toFixed(1)}s`);
        setCheck({ ok: false, text: why.charAt(0).toUpperCase() + why.slice(1) + "." });
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [recipe]);

  async function publish() {
    if (!hasAdena()) {
      setShowCli(true);
      setMsg("No Adena wallet found in this browser. Use the gnokey command below, or install Adena from adena.app.");
      setState("error");
      return;
    }
    setState("busy");
    setMsg("");
    try {
      const res = await callRealm(MOVES_PATH, "Publish", [recipe.trim()], GAS);
      setState("done");
      setMsg(`Published in block ${res.height}. It shows below in a few seconds.`);
      setTimeout(() => router.refresh(), 4000);
    } catch (e) {
      setState("error");
      setMsg((e as Error).message);
    }
  }

  const ok = !!check?.ok && state !== "busy" && state !== "checking";
  return (
    <div className="card p-6">
      <h2 className="font-display text-xl">Publish a move</h2>
      <p className="mt-2 text-amber-50/70">
        Build a move in the game&apos;s{" "}
        <a href={GAME_URL} className="font-semibold text-amber-300 underline underline-offset-4">
          Moves panel
        </a>{" "}
        and press <em>Publish on chain</em> there, or paste a recipe here.
      </p>
      <label className="mt-5 block text-sm text-amber-50/70" htmlFor="recipe">
        Recipe (name/recharge/effects)
      </label>
      <input
        id="recipe"
        value={recipe}
        onChange={(e) => setRecipe(e.target.value)}
        placeholder="Blink Thief/84/D82S11"
        spellCheck={false}
        autoComplete="off"
        className="mt-1 w-full rounded-md border border-[#d4a64a]/40 bg-black/30 px-3 py-2.5 font-mono text-sm text-[#efe2c4] outline-none focus:border-[#d4a64a]"
        aria-describedby="recipe-check"
      />
      <p id="recipe-check" aria-live="polite" className={`mt-2 min-h-5 text-sm ${check ? (check.ok ? "text-emerald-300" : "text-red-300") : "text-amber-50/50"}`}>
        {state === "checking" ? "Checking with the chain…" : (check?.text ?? "")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="btn btn-gold" disabled={!ok} onClick={publish}>
          {state === "busy" ? "Waiting for wallet…" : "Publish with Adena"}
        </button>
        <button className="text-sm text-amber-50/60 underline-offset-4 hover:underline" onClick={() => setShowCli((s) => !s)}>
          {showCli ? "Hide the gnokey command" : "Use gnokey instead"}
        </button>
      </div>
      {msg && <p className={`mt-3 text-sm ${state === "error" ? "text-red-300" : "text-emerald-300"}`}>{msg}</p>}
      {showCli && (
        <code className="mt-3 block overflow-x-auto whitespace-pre rounded-md bg-black/40 p-3 text-xs text-amber-50/80">
          {gnokeyCommand("Publish", [recipe.trim() || "Blink Thief/84/D82S11"], MOVES_PATH, GAS)}
        </code>
      )}
      <p className="mt-4 text-xs text-amber-50/50">
        Publishing costs a little testnet GNOT, free at the{" "}
        <a href={FAUCET_URL} className="underline underline-offset-4" target="_blank" rel="noreferrer">
          faucet
        </a>
        . Each address can publish up to 32 moves.
      </p>
    </div>
  );
}
