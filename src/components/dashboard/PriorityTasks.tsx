import { motion } from 'framer-motion'
import { CheckCircle2, Circle, Flame } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { formatShortDate, getProjectName } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type PriorityTasksProps = {
  tasks: Task[]
  projects: Project[]
  onToggleComplete: (taskId: string) => void
  onOpenTask: (task: Task) => void
}

export function PriorityTasks({
  tasks,
  projects,
  onToggleComplete,
  onOpenTask,
}: PriorityTasksProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Priority tasks</h2>
          <p className="mt-0.5 text-meta">High &amp; urgent open items</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/tasks">All tasks</Link>
        </Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No urgent tasks"
          description="High and urgent open tasks will appear here."
          className="py-8"
        />
      ) : (
        <ul className="divide-y divide-border">
          {tasks.slice(0, 5).map((task) => {
            const completed = task.status === 'completed'
            return (
              <li key={task.id} className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => onToggleComplete(task.id)}
                  className="mt-0.5 shrink-0 rounded-full text-muted-foreground transition-ui hover:text-brand-teal"
                  aria-label={`Mark "${task.title}" complete`}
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
                  className="min-w-0 flex-1 text-left transition-ui hover:opacity-80"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-foreground">
                      {task.title}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <p className="mt-0.5 text-meta">
                    {getProjectName(projects, task.projectId)}
                    {task.dueDate ? ` · ${formatShortDate(task.dueDate)}` : ''}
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
