// Placeholder while a page reads the chain.
export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="h-10 w-72 animate-pulse rounded-lg bg-panel" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-24 animate-pulse" />
        ))}
      </div>
      <div className="card h-80 animate-pulse" />
      <span className="sr-only">Reading the chain…</span>
    </div>
  );
}
