import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

type StatCardProps = {
  label: string
  value: number | string
  helper: string
  href: string
  icon: LucideIcon
  tone?: 'default' | 'mint' | 'warning' | 'info'
}

const toneClasses = {
  default: 'bg-soft text-brand-midnight dark:text-brand-blue',
  mint: 'bg-[color-mix(in_srgb,var(--brand-teal)_15%,transparent)] text-success',
  warning: 'bg-[color-mix(in_srgb,var(--warning)_15%,transparent)] text-warning',
  info: 'bg-[color-mix(in_srgb,var(--info)_15%,transparent)] text-info',
} as const

export function StatCard({
  label,
  value,
  helper,
  href,
  icon: Icon,
  tone = 'default',
}: StatCardProps) {
  return (
    <Link
      to={href}
      className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-card transition-ui hover:border-brand-blue/30 hover:bg-surface-secondary"
    >
      <div className="min-w-0">
        <p className="text-meta">{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
        <p className="mt-1 truncate text-[12px] text-text-muted">{helper}</p>
      </div>
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-ui group-hover:scale-105',
          toneClasses[tone],
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      </div>
    </Link>
  )
}
