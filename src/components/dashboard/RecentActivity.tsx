import { motion } from 'framer-motion'
import { BookMarked, Briefcase, CheckSquare, FolderKanban, Target } from 'lucide-react'
import type { ActivityItem } from '@/types'

type RecentActivityProps = {
  items: ActivityItem[]
}

const categoryIcon = {
  task: CheckSquare,
  project: FolderKanban,
  note: BookMarked,
  habit: Target,
  client: Briefcase,
} as const

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.12 }}
      className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="mb-3">
        <h2 className="text-[15px] font-medium text-foreground">Recent activity</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">Latest moves across your workspace</p>
      </div>

      <ul className="space-y-3">
        {items.map((item, index) => {
          const Icon = categoryIcon[item.category]
          return (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.03 * index, duration: 0.2 }}
              className="flex gap-3"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0 flex-1 border-b border-border pb-3 last:border-0 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{item.timeLabel}</span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </motion.section>
  )
}
