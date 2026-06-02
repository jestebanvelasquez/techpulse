export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Header skeleton */}
      <header className="mb-8">
        <div className="mb-1 h-8 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-72 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </header>

      {/* Search skeleton */}
      <div className="mb-6 h-10 w-full animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />

      {/* Topic chips skeleton */}
      <div className="mb-8 flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-7 w-16 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800"
          />
        ))}
      </div>

      {/* Article cards skeleton */}
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="mb-3 flex items-center gap-2">
              <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-5 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <div className="mb-2 h-5 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="mb-1 h-5 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="mb-3 flex gap-1.5">
              <div className="h-4 w-12 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-4 w-16 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-3 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
            <div className="mt-2 h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
