import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { ProgressRing } from '@/components/common/ProgressRing'
import { cn } from '@/lib/utils'
import type { DashboardStat } from '@/types'

type StatCardProps = {
  stat: DashboardStat
  index?: number
}

const trendIcon = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  neutral: Minus,
} as const

export function StatCard({ stat }: StatCardProps) {
  const Icon = trendIcon[stat.trend]
  const progress = stat.progress ?? Math.min(100, Math.round((stat.value / 50) * 100))

  return (
    <article className="rounded-lg border border-border bg-card p-3.5 shadow-card transition-ui hover:bg-surface-secondary">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-muted-foreground">{stat.label}</p>
          <p className="mt-1.5 text-[28px] font-medium leading-none tracking-tight text-foreground">
            {stat.value}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                stat.trend === 'up' &&
                  'bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success',
                stat.trend === 'down' &&
                  'bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] text-warning',
                stat.trend === 'neutral' && 'bg-muted text-muted-foreground',
              )}
            >
              <Icon className="h-3 w-3" />
              {stat.change}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{stat.helper}</p>
        </div>
        <ProgressRing value={progress} size={44} strokeWidth={4} className="shrink-0 text-[10px]" />
      </div>
    </article>
  )
}
