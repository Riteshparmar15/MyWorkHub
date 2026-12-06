import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-soft text-accent-foreground',
        outline: 'border-border text-text-secondary',
        mint: 'border-transparent bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success',
        info: 'border-transparent bg-[color-mix(in_srgb,var(--info)_14%,transparent)] text-info',
        success:
          'border-transparent bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success',
        warning:
          'border-transparent bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] text-warning',
        danger:
          'border-transparent bg-[color-mix(in_srgb,var(--danger)_14%,transparent)] text-danger',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
