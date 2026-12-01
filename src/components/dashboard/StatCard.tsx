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
  default: 'bg-primary/10 text-primary',
  mint: 'bg-success/12 text-success',
  warning: 'bg-warning/12 text-warning',
  info: 'bg-info/12 text-info',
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
      className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-card transition-ui hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-elevated"
    >
      <div className="min-w-0">
        <p className="text-[12px] font-medium text-text-secondary">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
          {value}
        </p>
        <p className="mt-1 truncate text-[12px] text-text-muted">{helper}</p>
      </div>
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-ui group-hover:scale-105',
          toneClasses[tone],
        )}
      >
        <Icon className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
      </div>
    </Link>
  )
}
