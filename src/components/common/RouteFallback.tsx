export function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4" aria-busy="true" aria-label="Loading page">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
      <div className="h-4 w-72 max-w-full animate-pulse rounded-md bg-muted/80" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="h-36 animate-pulse rounded-2xl bg-muted/70" />
        <div className="h-36 animate-pulse rounded-2xl bg-muted/70" />
        <div className="hidden h-36 animate-pulse rounded-2xl bg-muted/70 xl:block" />
      </div>
    </div>
  )
}
