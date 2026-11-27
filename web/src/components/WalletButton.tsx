"use client";

import { useEffect, useState } from "react";
import { connect, hasAdena } from "@/lib/wallet";

export function WalletButton() {
  const [address, setAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Adena injects itself after load; give it a moment.
    const t = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return <span className="btn btn-ghost opacity-60">Wallet</span>;

  if (!hasAdena()) {
    return (
      <a className="btn btn-ghost" href="https://adena.app" target="_blank" rel="noreferrer">
        Get Adena
      </a>
    );
  }

  if (address) {
    return (
      <span className="btn btn-ghost num" title={address}>
        {address.slice(0, 7)}…{address.slice(-4)}
      </span>
    );
  }

  return (
    <button
      className="btn btn-gold"
      title={error ?? undefined}
      onClick={async () => {
        setError(null);
        try {
          setAddress(await connect());
        } catch (e) {
          setError((e as Error).message);
        }
      }}
    >
      {error ? "Retry connect" : "Connect wallet"}
    </button>
  );
}
