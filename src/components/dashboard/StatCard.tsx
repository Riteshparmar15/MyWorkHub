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
  default: 'bg-[#4057C8]/10 text-[#4057C8] dark:bg-[#6D83F2]/15 dark:text-[#8EA1FF]',
  mint: 'bg-[#16A36A]/10 text-[#16A36A] dark:bg-[#16A36A]/15 dark:text-[#34D399]',
  warning: 'bg-[#F0A13A]/12 text-[#D98218] dark:bg-[#F0A13A]/15 dark:text-[#F0A13A]',
  info: 'bg-[#4057C8]/10 text-[#4057C8] dark:bg-[#6D83F2]/15 dark:text-[#8EA1FF]',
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
