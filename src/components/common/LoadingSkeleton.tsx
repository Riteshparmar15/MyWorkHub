import { cn } from '@/lib/utils'

type LoadingSkeletonProps = {
  className?: string
}

export function LoadingSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted motion-reduce:animate-none', className)}
      aria-hidden="true"
    />
  )
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <LoadingSkeleton className="h-6 w-40" />
        <LoadingSkeleton className="h-3.5 w-72 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <LoadingSkeleton className="h-20" />
        <LoadingSkeleton className="h-20" />
        <LoadingSkeleton className="h-20" />
        <LoadingSkeleton className="h-20" />
      </div>
      <LoadingSkeleton className="h-52" />
    </div>
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, index) => (
        <LoadingSkeleton key={index} className="h-11 w-full" />
      ))}
    </div>
  )
}
