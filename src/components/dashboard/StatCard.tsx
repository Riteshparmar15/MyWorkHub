import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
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

export function StatCard({ stat, index = 0 }: StatCardProps) {
  const Icon = trendIcon[stat.trend]

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: index * 0.05 }}
      whileHover={{ y: -2 }}
      className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{stat.label}</p>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
            stat.trend === 'up' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
            stat.trend === 'down' && 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
            stat.trend === 'neutral' && 'bg-muted text-muted-foreground',
          )}
        >
          <Icon className="h-3 w-3" />
          {stat.change}
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">{stat.value}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{stat.helper}</p>
    </motion.article>
  )
}
