import { Check, CheckSquare, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatShortDate, isSameDay, priorityRank, todayISO } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type TaskFilterTab = 'all' | 'in_progress' | 'today' | 'completed'

type MyTasksPanelProps = {
  tasks: Task[]
  projects: Project[]
  onToggleComplete: (id: string) => void
  onOpenTask: (task: Task) => void
  onCreateTask: () => void
}

const filterTabs: { id: TaskFilterTab; label: string }[] = [
  { id: 'all', label: 'All open' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'today', label: 'Due today' },
  { id: 'completed', label: 'Completed' },
]

export function MyTasksPanel({
  tasks,
  projects,
  onToggleComplete,
  onOpenTask,
  onCreateTask,
}: MyTasksPanelProps) {
  const [tab, setTab] = useState<TaskFilterTab>('all')
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null)
  const today = todayISO()

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>()
    for (const p of projects) map.set(p.id, p)
    return map
  }, [projects])

  const filteredTasks = useMemo(() => {
    const nonArchived = tasks.filter((t) => t.status !== 'archived')
    let list: Task[]
    switch (tab) {
      case 'in_progress':
        list = nonArchived.filter((t) => t.status === 'in_progress')
        break
      case 'today':
        list = nonArchived.filter(
          (t) => t.status !== 'completed' && (t.myDay || isSameDay(t.dueDate, today)),
        )
        break
      case 'completed':
        list = nonArchived.filter((t) => t.status === 'completed')
        break
      default:
        list = nonArchived.filter((t) => t.status !== 'completed')
        break
    }
    return [...list].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority)).slice(0, 7)
  }, [tasks, tab, today])

  const handleToggle = (task: Task) => {
    if (task.status !== 'completed') {
      setJustCompletedId(task.id)
      window.setTimeout(() => setJustCompletedId((cur) => (cur === task.id ? null : cur)), 600)
    }
    onToggleComplete(task.id)
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-section-title text-foreground">My Tasks</h2>
          <p className="mt-0.5 text-meta">Filter, complete, or inspect active work</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={onCreateTask}>
            <Plus className="h-3.5 w-3.5" />
            Add task
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/tasks">View all</Link>
          </Button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Filter tasks"
        className="mb-3 flex flex-wrap gap-1 rounded-lg bg-muted/70 p-1"
      >
        {filterTabs.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[12px] font-medium transition-ui',
                active
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-text-secondary hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={tab === 'completed' ? 'No completed tasks yet' : 'No tasks in this view'}
          description="Create a task or switch tabs to view your workspace queue."
          className="py-8"
          action={
            tab !== 'completed' ? (
              <Button size="sm" onClick={onCreateTask}>
                <Plus className="h-3.5 w-3.5" />
                New task
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="divide-y divide-border">
          {filteredTasks.map((task) => {
            const done = task.status === 'completed'
            const project = task.projectId ? projectMap.get(task.projectId) : undefined
            const isOverdue = Boolean(!done && task.dueDate && task.dueDate < today)
            const celebrating = justCompletedId === task.id

            return (
              <li
                key={task.id}
                className={cn(
                  'group flex items-center gap-3 py-2.5 transition-ui',
                  celebrating && 'bg-[#16A36A]/8 rounded-md px-1.5',
                )}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(task)}
                  aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
                  className={cn(
                    'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-ui',
                    done
                      ? 'border-[#16A36A] bg-[#16A36A] text-white'
                      : 'border-input bg-background hover:border-primary',
                  )}
                >
                  {done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                </button>

                <button
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p
                    className={cn(
                      'truncate text-[13px] font-medium transition-colors',
                      done
                        ? 'text-text-muted line-through'
                        : 'text-foreground group-hover:text-primary',
                    )}
                  >
                    {task.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                    {project ? <span className="truncate">{project.name}</span> : null}
                    {task.dueDate ? (
                      <span className={cn(isOverdue && 'font-medium text-danger')}>
                        {isOverdue ? 'Overdue · ' : ''}
                        {formatShortDate(task.dueDate)}
                      </span>
                    ) : null}
                    {task.status === 'in_progress' ? (
                      <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[10px] font-medium text-primary">
                        In progress
                      </span>
                    ) : null}
                  </div>
                </button>

                <PriorityBadge priority={task.priority} />
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
