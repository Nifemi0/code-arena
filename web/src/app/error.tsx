"use client";

// Shown when a page can't read the chain (node down, network hiccup).
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto max-w-xl space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold">Couldn&apos;t reach the arena</h1>
      <p className="text-muted">
        The page reads live data from Gno.land and the node didn&apos;t answer. The arena itself is fine: every match is
        stored on-chain.
      </p>
      {error.message && <p className="num text-xs text-muted">{error.message}</p>}
      <button className="btn btn-gold" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
