import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ErrorStateProps = {
  title?: string
  description?: string
  onRetry?: () => void
  action?: ReactNode
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this view. Your data is still safe in this browser.',
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-border bg-card px-6 py-10 text-center shadow-card',
        className,
      )}
    >
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] text-danger">
        <AlertTriangle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="text-section-title text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-body text-muted-foreground">{description}</p>
      {(onRetry || action) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          {action}
        </div>
      )}
    </div>
  )
}
