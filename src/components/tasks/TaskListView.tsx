import { motion } from 'framer-motion'
import {
  Archive,
  ArchiveRestore,
  Briefcase,
  Calendar,
  CheckCircle2,
  Circle,
  Copy,
  MoreHorizontal,
  Trash2,
} from 'lucide-react'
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
import { cn } from '@/lib/utils'
import {
  formatShortDate,
  getClientName,
  getProjectName,
  statusLabel,
  todayISO,
} from '@/lib/workspace-utils'
import type { Client, Project, Task } from '@/types'

type TaskListViewProps = {
  tasks: Task[]
  projects: Project[]
  clients?: Client[]
  selectedIds: string[]
  onToggleSelect: (taskId: string) => void
  onToggleSelectAll: () => void
  onOpen: (task: Task) => void
  onToggleComplete: (taskId: string) => void
  onEdit: (task: Task) => void
  onDuplicate: (task: Task) => void
  onArchive: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskListView({
  tasks,
  projects,
  clients = [],
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpen,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
}: TaskListViewProps) {
  const today = todayISO()
  const allSelected = tasks.length > 0 && tasks.every((task) => selectedIds.includes(task.id))

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
      <div className="hidden grid-cols-[24px_24px_minmax(0,1.8fr)_120px_100px_110px_minmax(0,1fr)_36px] items-center gap-3 border-b border-border bg-surface-secondary px-4 py-2.5 text-label md:grid">
        <input
          type="checkbox"
          checked={allSelected}
          onChange={onToggleSelectAll}
          aria-label="Select all tasks"
          className="h-4 w-4 rounded border-border accent-[var(--brand-teal)]"
        />
        <span className="sr-only">Done</span>
        <span>Task</span>
        <span>Status</span>
        <span>Priority</span>
        <span>Due date</span>
        <span>Project / Client</span>
        <span className="sr-only">Actions</span>
      </div>

      <ul className="divide-y divide-border">
        {tasks.map((task) => {
          const completed = task.status === 'completed'
          const overdue =
            Boolean(task.dueDate) &&
            (task.dueDate as string) < today &&
            task.status !== 'completed' &&
            task.status !== 'archived'
          const checked = selectedIds.includes(task.id)

          return (
            <li
              key={task.id}
              className={cn(
                'grid grid-cols-[24px_24px_minmax(0,1fr)_36px] items-center gap-3 px-4 py-3 transition-ui hover:bg-hover/50 md:grid-cols-[24px_24px_minmax(0,1.8fr)_120px_100px_110px_minmax(0,1fr)_36px]',
                completed && 'opacity-70',
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleSelect(task.id)}
                aria-label={`Select "${task.title}"`}
                className="h-4 w-4 rounded border-border accent-[var(--brand-teal)]"
              />

              <button
                type="button"
                onClick={() => onToggleComplete(task.id)}
                className="text-muted-foreground transition-ui hover:text-brand-teal"
                aria-label={completed ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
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
                onClick={() => onOpen(task)}
                className="min-w-0 text-left"
              >
                <p
                  className={cn(
                    'truncate text-[13px] font-medium text-foreground hover:text-brand-blue',
                    completed && 'line-through decoration-muted-foreground/70',
                  )}
                >
                  {task.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary md:hidden">
                  <span>{statusLabel(task.status)}</span>
                  <span>·</span>
                  <span className="capitalize">{task.priority}</span>
                  {task.dueDate ? (
                    <>
                      <span>·</span>
                      <span className={overdue ? 'text-danger' : undefined}>
                        {formatShortDate(task.dueDate)}
                      </span>
                    </>
                  ) : null}
                  {task.projectId ? (
                    <>
                      <span>·</span>
                      <span className="truncate">{getProjectName(projects, task.projectId)}</span>
                    </>
                  ) : null}
                  {task.clientId ? (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 truncate text-brand-blue">
                        <Briefcase className="h-3 w-3 shrink-0" />
                        {getClientName(clients, task.clientId)}
                      </span>
                    </>
                  ) : null}
                </div>
              </button>

              <div className="hidden md:block">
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
              </div>

              <div className="hidden md:block">
                <PriorityBadge priority={task.priority} />
              </div>

              <div className="hidden items-center gap-1.5 text-meta md:flex">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className={cn('truncate', overdue && 'font-medium text-danger')}>
                  {formatShortDate(task.dueDate)}
                </span>
              </div>

              <div className="hidden min-w-0 text-meta md:block">
                <span className="block truncate">{getProjectName(projects, task.projectId)}</span>
                {task.clientId ? (
                  <span className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] font-medium text-brand-blue">
                    <Briefcase className="h-3 w-3 shrink-0" />
                    <span className="truncate">{getClientName(clients, task.clientId)}</span>
                  </span>
                ) : null}
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={`Actions for "${task.title}"`}>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onOpen(task)}>Open details</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onEdit(task)}>Edit</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDuplicate(task)}>
                    <Copy className="text-muted-foreground" /> Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onArchive(task)}>
                    {task.status === 'archived' ? (
                      <>
                        <ArchiveRestore className="text-muted-foreground" /> Restore
                      </>
                    ) : (
                      <>
                        <Archive className="text-muted-foreground" /> Archive
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => onDelete(task)}
                  >
                    <Trash2 /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
