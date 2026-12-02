import { ChevronLeft, ChevronRight, FolderKanban, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressRing } from '@/components/common/ProgressRing'
import { StatusBadge } from '@/components/common/StatusBadge'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { formatShortDate, todayISO } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type ActiveProjectTileProps = {
  projects: Project[]
  tasks: Task[]
  index?: number
  className?: string
}

function deriveHealthBadge(project: Project, today: string): {
  label: string
  tone: 'success' | 'warning' | 'info' | 'default'
} {
  if (project.status === 'on_hold') return { label: 'On hold', tone: 'warning' }
  if (project.status === 'planning') return { label: 'Planning', tone: 'info' }
  if (project.deadline && project.deadline < today && project.progress < 100) {
    return { label: 'At risk', tone: 'warning' }
  }
  return { label: 'On track', tone: 'success' }
}

export function ActiveProjectTile({
  projects,
  tasks,
  index = 3,
  className,
}: ActiveProjectTileProps) {
  const activeProjects = useMemo(
    () =>
      projects.filter((p) => p.status !== 'archived' && p.status !== 'completed'),
    [projects],
  )
  const [cursor, setCursor] = useState(0)
  const today = todayISO()

  const safeIndex = activeProjects.length > 0 ? cursor % activeProjects.length : 0
  const current = activeProjects[safeIndex] ?? null

  const openTaskCount = useMemo(() => {
    if (!current) return 0
    return tasks.filter(
      (t) => t.projectId === current.id && t.status !== 'completed' && t.status !== 'archived',
    ).length
  }, [tasks, current])

  const nextTask = useMemo(() => {
    if (!current) return null
    return (
      tasks.find(
        (t) => t.projectId === current.id && t.status !== 'completed' && t.status !== 'archived',
      ) ?? null
    )
  }, [tasks, current])

  return (
    <BentoCard index={index} ariaLabel="Active project progress" className={className}>
      <BentoCardHeader
        title="Active Project"
        subtitle={
          activeProjects.length > 1
            ? `${safeIndex + 1} of ${activeProjects.length} active`
            : 'Current milestone'
        }
        icon={<FolderKanban className="h-4 w-4" />}
        action={
          activeProjects.length > 1 ? (
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="h-7 w-7 rounded-lg"
                aria-label="Previous project"
                onClick={() =>
                  setCursor((c) => (c - 1 + activeProjects.length) % activeProjects.length)
                }
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="h-7 w-7 rounded-lg"
                aria-label="Next project"
                onClick={() => setCursor((c) => (c + 1) % activeProjects.length)}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link to="/projects">All</Link>
            </Button>
          )
        }
      />

      {!current ? (
        <EmptyState
          icon={FolderKanban}
          title="No active projects"
          description="Start a project to track milestones and delivery health."
          className="py-6"
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/projects?create=1">
                <Plus className="h-3.5 w-3.5" />
                New project
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3">
          {(() => {
            const health = deriveHealthBadge(current, today)
            return (
              <>
                <div className="flex items-center gap-3.5">
                  <ProgressRing value={current.progress} size={64} strokeWidth={6} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <StatusBadge label={health.label} tone={health.tone} />
                    <Link
                      to={`/projects/${current.id}`}
                      className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
                    >
                      {current.name}
                    </Link>
                    <p className="text-xs text-text-muted">
                      {openTaskCount} open {openTaskCount === 1 ? 'task' : 'tasks'}
                      {current.deadline ? ` · Due ${formatShortDate(current.deadline)}` : ''}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border/70 bg-surface-secondary/70 px-3 py-2.5">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                    Next milestone
                  </p>
                  <p className="mt-0.5 truncate text-xs font-medium text-foreground">
                    {nextTask ? nextTask.title : current.description || 'All linked tasks completed'}
                  </p>
                </div>
              </>
            )
          })()}
        </div>
      )}
    </BentoCard>
  )
}
