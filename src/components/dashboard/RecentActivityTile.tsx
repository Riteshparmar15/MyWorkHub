import {
  Activity,
  BookMarked,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  ScrollText,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import type { DerivedActivity } from '@/lib/dashboard-utils'

type RecentActivityTileProps = {
  items: DerivedActivity[]
  shippedCount: number
  rangeLabel: string
  index?: number
  className?: string
}

const categoryIcon = {
  task: CheckSquare,
  project: FolderKanban,
  note: BookMarked,
  journal: ScrollText,
  client: Briefcase,
} as const

export function RecentActivityTile({
  items,
  shippedCount,
  rangeLabel,
  index = 7,
  className,
}: RecentActivityTileProps) {
  return (
    <BentoCard index={index} ariaLabel="Recent activity and what I shipped" className={className}>
      <BentoCardHeader
        title="What I Shipped &amp; Recent Activity"
        subtitle={`Latest momentum across your encrypted workspace (${rangeLabel})`}
        icon={<Activity className="h-4 w-4" />}
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-teal/12 px-2.5 py-0.5 text-[11px] font-medium text-success">
            <CheckCircle2 className="h-3 w-3" />
            {shippedCount} shipped
          </span>
        }
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/analytics">Reports</Link>
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No recent activity yet"
          description="Completed tasks, project updates, notes, and journal entries appear here automatically."
          className="py-6"
        />
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((item) => {
            const Icon = categoryIcon[item.category]
            return (
              <li key={item.id}>
                <Link
                  to={item.href}
                  className="flex items-start gap-3 rounded-xl border border-border/75 bg-surface-secondary/45 p-3 transition-colors hover:bg-hover/70"
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-text-muted">{item.timeLabel}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-text-secondary">{item.detail}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </BentoCard>
  )
}
