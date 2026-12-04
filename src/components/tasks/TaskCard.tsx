import { motion } from 'framer-motion'
import { Briefcase, Calendar, CheckCircle2, Circle, MoreHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatShortDate, getClientName, getProjectName, statusLabel } from '@/lib/workspace-utils'
import { cn } from '@/lib/utils'
import type { Client, Project, Task } from '@/types'

type TaskCardProps = {
  task: Task
  projects: Project[]
  clients?: Client[]
  onOpen: (task: Task) => void
  onToggleComplete: (taskId: string) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  compact?: boolean
}

export function TaskCard({
  task,
  projects,
  clients = [],
  onOpen,
  onToggleComplete,
  onEdit,
  onDelete,
  compact = false,
}: TaskCardProps) {
  const completed = task.status === 'completed'

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className={cn(
        'rounded-lg border border-border bg-card p-3.5 shadow-card transition-ui hover:bg-surface-secondary',
        completed && 'opacity-70',
        compact && 'p-3',
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => {
            onToggleComplete(task.id)
            if (!completed) toast.success('Task completed', { description: task.title })
          }}
          className="mt-0.5 text-muted-foreground transition-ui hover:text-brand-teal"
          aria-label={completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {completed ? (
            <motion.span
              key="done"
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.16 }}
            >
              <CheckCircle2 className="h-5 w-5 text-brand-teal" />
            </motion.span>
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <button type="button" onClick={() => onOpen(task)} className="min-w-0 flex-1 text-left">
          <p
            className={cn(
              'text-sm font-medium text-foreground',
              completed && 'line-through decoration-muted-foreground/70',
            )}
          >
            {task.title}
          </p>
          {!compact && task.description ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {task.description}
            </p>
          ) : null}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <StatusBadge
              label={statusLabel(task.status)}
              tone={
                task.status === 'completed'
                  ? 'success'
                  : task.status === 'in_progress'
                    ? 'info'
                    : task.status === 'archived'
                      ? 'default'
                      : 'mint'
              }
            />
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {task.category}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[11px] text-muted-foreground">
            <span>{getProjectName(projects, task.projectId)}</span>
            {task.clientId ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 font-medium text-brand-blue">
                <Briefcase className="h-3 w-3" />
                {getClientName(clients, task.clientId)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatShortDate(task.dueDate)}
            </span>
          </div>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Task actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onOpen(task)}>Open details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(task)}>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => onDelete(task)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.article>
  )
}
