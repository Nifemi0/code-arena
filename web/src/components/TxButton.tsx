"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callArena, gnokeyCommand, hasAdena } from "@/lib/wallet";

// A button that calls an arena function through the user's wallet, with a
// fallback showing the same call as a gnokey command.

export function TxButton({
  func,
  args,
  label,
  variant = "gold",
  size,
  onDone,
}: {
  func: string;
  args: string[];
  label: string;
  variant?: "gold" | "ghost";
  size?: "xl";
  onDone?: (hash: string) => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [showCli, setShowCli] = useState(false);

  async function run() {
    if (!hasAdena()) {
      setShowCli(true);
      return;
    }
    setState("busy");
    setMsg("");
    try {
      const res = await callArena(func, args);
      setState("done");
      setMsg(`Done in block ${res.height}`);
      onDone?.(res.hash);
      router.refresh();
    } catch (e) {
      setState("error");
      setMsg((e as Error).message);
    }
  }

  return (
    <div className={`inline-flex flex-col gap-1 ${size === "xl" ? "items-center" : ""}`}>
      <div className={`flex items-center gap-2 ${size === "xl" ? "flex-col" : ""}`}>
        <button className={`btn btn-${variant} ${size === "xl" ? "btn-xl" : ""}`} disabled={state === "busy"} onClick={run}>
          {state === "busy" ? "Waiting for wallet…" : label}
        </button>
        <button className="text-xs text-muted underline-offset-2 hover:underline" onClick={() => setShowCli((s) => !s)}>
          {showCli ? "hide command" : "use gnokey"}
        </button>
      </div>
      {msg && <span className={`text-xs ${state === "error" ? "text-danger" : "text-muted"}`}>{msg}</span>}
      {showCli && (
        <code className="block max-w-full overflow-x-auto whitespace-pre rounded-md bg-panel-2 p-2 text-xs text-muted">
          {gnokeyCommand(func, args)}
        </code>
      )}
    </div>
  );
}
