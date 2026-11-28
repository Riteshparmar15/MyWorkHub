import { motion } from 'framer-motion'
import { Briefcase, CalendarClock, FolderKanban, ListTodo } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import type { DeadlineItem } from '@/types'

type UpcomingDeadlinesProps = {
  items: DeadlineItem[]
}

const typeMeta = {
  task: { icon: ListTodo, label: 'Task' },
  project: { icon: FolderKanban, label: 'Project' },
  client: { icon: Briefcase, label: 'Client' },
} as const

export function UpcomingDeadlines({ items }: UpcomingDeadlinesProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.1 }}
      className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-primary" />
          <div>
            <h2 className="text-base font-semibold text-foreground">Upcoming deadlines</h2>
            <p className="text-sm text-muted-foreground">Next commitments on your radar</p>
          </div>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/calendar">Calendar</Link>
        </Button>
      </div>

      <ul className="space-y-2.5">
        {items.map((item, index) => {
          const meta = typeMeta[item.type]
          const Icon = meta.icon
          return (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * index, duration: 0.2 }}
              className="flex items-center gap-3 rounded-xl border border-border bg-background/60 px-3 py-2.5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                <p className="text-xs text-muted-foreground">
                  {meta.label} · {item.dateLabel}
                </p>
              </div>
              <PriorityBadge priority={item.priority} />
            </motion.li>
          )
        })}
      </ul>
    </motion.section>
  )
}
