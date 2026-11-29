import { Activity, BookMarked, Briefcase, CheckSquare, FolderKanban, ScrollText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import type { DerivedActivity } from '@/lib/dashboard-utils'

type RecentActivityProps = {
  items: DerivedActivity[]
}

const categoryIcon = {
  task: CheckSquare,
  project: FolderKanban,
  note: BookMarked,
  journal: ScrollText,
  client: Briefcase,
} as const

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3">
        <h2 className="text-section-title text-foreground">Recent activity</h2>
        <p className="mt-0.5 text-meta">Latest updates from your stored records</p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity"
          description="Updates to tasks, projects, notes, clients, and journal entries will show here."
          className="py-8"
        />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const Icon = categoryIcon[item.category]
            return (
              <li key={item.id}>
                <Link
                  to={item.href}
                  className="flex items-start gap-3 rounded-md px-1 py-2.5 transition-ui hover:bg-hover/60"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate text-[13px] font-medium text-foreground">{item.title}</p>
                      <span className="shrink-0 text-[11px] text-text-muted">{item.timeLabel}</span>
                    </div>
                    <p className="mt-0.5 truncate text-meta">{item.detail}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
