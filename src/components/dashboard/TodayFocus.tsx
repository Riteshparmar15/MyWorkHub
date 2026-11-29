import { motion } from 'framer-motion'
import { CheckCircle2, Circle, Plus, SunMedium } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatShortDate, getProjectName } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type TodayFocusProps = {
  tasks: Task[]
  projects: Project[]
  onToggleComplete: (taskId: string) => void
  onOpenTask: (task: Task) => void
  onCreateTask: () => void
}

export function TodayFocus({
  tasks,
  projects,
  onToggleComplete,
  onOpenTask,
  onCreateTask,
}: TodayFocusProps) {
  const completedCount = tasks.filter((task) => task.status === 'completed').length

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Today&apos;s focus</h2>
          <p className="mt-0.5 text-meta">
            {tasks.length === 0
              ? 'No tasks scheduled for today'
              : `${completedCount} of ${tasks.length} completed`}
          </p>
        </div>
        <Button asChild variant="soft" size="sm">
          <Link to="/my-day">Open My Day</Link>
        </Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={SunMedium}
          title="Clear schedule today"
          description="Add a task to My Day or set a due date for today to focus on it here."
          className="py-8"
          action={
            <Button size="sm" onClick={onCreateTask}>
              <Plus className="h-4 w-4" /> Add task
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-border">
          {tasks.slice(0, 6).map((task) => {
            const completed = task.status === 'completed'
            return (
              <li key={task.id} className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => onToggleComplete(task.id)}
                  className="mt-0.5 shrink-0 rounded-full text-muted-foreground transition-ui hover:text-brand-teal"
                  aria-label={completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`}
                >
                  {completed ? (
                    <motion.span
                      key="done"
                      initial={{ scale: 0.75 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex"
                    >
                      <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                    </motion.span>
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTask(task)}
                  className={cn(
                    'min-w-0 flex-1 text-left transition-ui hover:opacity-80',
                    completed && 'opacity-60',
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'truncate text-[13px] font-medium text-foreground',
                        completed && 'line-through decoration-muted-foreground/70',
                      )}
                    >
                      {task.title}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <p className="mt-0.5 text-meta">
                    {getProjectName(projects, task.projectId)}
                    {task.dueDate ? ` · Due ${formatShortDate(task.dueDate)}` : ''}
                  </p>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
