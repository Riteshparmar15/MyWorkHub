import { Briefcase, CalendarClock, FolderKanban, ListTodo } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import type { DerivedDeadline } from '@/lib/dashboard-utils'
import { formatShortDate } from '@/lib/workspace-utils'

type UpcomingDeadlinesProps = {
  items: DerivedDeadline[]
  onOpenTaskId: (taskId: string) => void
}

const typeMeta = {
  task: { icon: ListTodo, label: 'Task' },
  project: { icon: FolderKanban, label: 'Project' },
  client: { icon: Briefcase, label: 'Client' },
} as const

export function UpcomingDeadlines({ items, onOpenTaskId }: UpcomingDeadlinesProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Upcoming schedule</h2>
          <p className="mt-0.5 text-meta">Deadlines &amp; follow-ups in selected range</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/calendar">Calendar</Link>
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No upcoming deadlines"
          description="Tasks, project deadlines, and client follow-ups in this date range will appear here."
          className="py-8"
        />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const meta = typeMeta[item.type]
            const Icon = meta.icon
            const content = (
              <>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-soft text-brand-blue">
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-foreground">{item.title}</p>
                  <p className="text-meta">
                    {meta.label} · {formatShortDate(item.date)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={
                      item.relativeLabel === 'Overdue'
                        ? 'text-[11px] font-medium text-danger'
                        : 'text-[11px] font-medium text-brand-midnight dark:text-brand-teal'
                    }
                  >
                    {item.relativeLabel}
                  </span>
                  <PriorityBadge priority={item.priority} />
                </div>
              </>
            )

            return (
              <li key={item.id}>
                {item.type === 'task' ? (
                  <button
                    type="button"
                    onClick={() => onOpenTaskId(item.sourceId)}
                    className="flex w-full items-center gap-3 rounded-md px-1 py-2.5 text-left transition-ui hover:bg-hover/60"
                  >
                    {content}
                  </button>
                ) : (
                  <Link
                    to={item.href}
                    className="flex items-center gap-3 rounded-md px-1 py-2.5 transition-ui hover:bg-hover/60"
                  >
                    {content}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
