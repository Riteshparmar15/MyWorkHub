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
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-brand-blue" strokeWidth={1.75} />
          <div>
            <h2 className="text-[15px] font-medium text-foreground">Upcoming deadlines</h2>
            <p className="text-[12px] text-muted-foreground">Next commitments on your radar</p>
          </div>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/calendar">Calendar</Link>
        </Button>
      </div>

      <ul className="divide-y divide-border">
        {items.map((item) => {
          const meta = typeMeta[item.type]
          const Icon = meta.icon
          return (
            <li key={item.id} className="flex items-center gap-3 py-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-soft text-brand-blue">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-foreground">{item.title}</p>
                <p className="text-[12px] text-muted-foreground">
                  {meta.label} · {item.dateLabel}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[11px] font-medium text-brand-midnight dark:text-brand-teal">
                  {item.relativeLabel ?? item.dateLabel}
                </span>
                <PriorityBadge priority={item.priority} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
