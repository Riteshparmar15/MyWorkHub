import { cn } from '@/lib/utils'

type LoadingSkeletonProps = {
  className?: string
}

export function LoadingSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[18px] bg-muted/80 motion-reduce:animate-none',
        className,
      )}
      aria-hidden="true"
    />
  )
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4" aria-busy="true" aria-label="Loading">
      {/* Header strip skeleton */}
      <LoadingSkeleton className="h-24 w-full" />

      {/* Asymmetric Bento Grid skeleton */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
        <LoadingSkeleton className="h-96 md:col-span-2 lg:col-span-6 lg:row-span-2" />
        <LoadingSkeleton className="h-96 md:col-span-1 lg:col-span-3 lg:row-span-2" />
        <LoadingSkeleton className="h-46 md:col-span-1 lg:col-span-3" />
        <LoadingSkeleton className="h-46 md:col-span-1 lg:col-span-3" />
        <LoadingSkeleton className="h-60 md:col-span-1 lg:col-span-4" />
        <LoadingSkeleton className="h-60 md:col-span-1 lg:col-span-4" />
        <LoadingSkeleton className="h-60 md:col-span-1 lg:col-span-4" />
        <LoadingSkeleton className="h-36 md:col-span-2 lg:col-span-12" />
      </div>
    </div>
  )
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, index) => (
        <LoadingSkeleton key={index} className="h-11 w-full rounded-xl" />
      ))}
    </div>
  )
}
