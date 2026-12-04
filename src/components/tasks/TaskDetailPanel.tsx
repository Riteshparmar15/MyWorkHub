import {
  Archive,
  ArchiveRestore,
  Briefcase,
  Calendar,
  Clock,
  Copy,
  FolderKanban,
  Trash2,
} from 'lucide-react'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import {
  PRIORITIES,
  TASK_STATUSES,
  formatDisplayDate,
  getClientLabel,
  getClientName,
  getProjectName,
  statusLabel,
} from '@/lib/workspace-utils'
import type { Client, Priority, Project, Task, TaskStatus } from '@/types'

type TaskDetailPanelProps = {
  task: Task | null
  projects: Project[]
  clients?: Client[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (task: Task) => void
  onToggleComplete: (taskId: string) => void
  onDelete: (task: Task) => void
  onUpdateTask?: (taskId: string, patch: Partial<Task>) => void
  onDuplicate?: (task: Task) => void
  onArchive?: (task: Task) => void
}

export function TaskDetailPanel({
  task,
  projects,
  clients = [],
  open,
  onOpenChange,
  onEdit,
  onToggleComplete,
  onDelete,
  onUpdateTask,
  onDuplicate,
  onArchive,
}: TaskDetailPanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-md p-0 sm:max-w-md">
        {task ? (
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b border-border p-5 pr-12">
              <SheetTitle className="text-left text-base font-semibold leading-snug">
                {task.title}
              </SheetTitle>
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
                <span className="text-meta">{task.category}</span>
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div>
                <p className="text-label">Description</p>
                <p className="mt-2 whitespace-pre-wrap text-body text-foreground">
                  {task.description || 'No description yet.'}
                </p>
              </div>

              {onUpdateTask ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="detail-status" className="text-label">
                      Status
                    </label>
                    <Select
                      id="detail-status"
                      value={task.status}
                      onChange={(event) =>
                        onUpdateTask(task.id, { status: event.target.value as TaskStatus })
                      }
                      className="h-9 text-xs"
                    >
                      {TASK_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="detail-priority" className="text-label">
                      Priority
                    </label>
                    <Select
                      id="detail-priority"
                      value={task.priority}
                      onChange={(event) =>
                        onUpdateTask(task.id, { priority: event.target.value as Priority })
                      }
                      className="h-9 text-xs"
                    >
                      {PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority.charAt(0).toUpperCase() + priority.slice(1)}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="detail-project" className="text-label">
                      Project
                    </label>
                    <Select
                      id="detail-project"
                      value={task.projectId ?? ''}
                      onChange={(event) =>
                        onUpdateTask(task.id, { projectId: event.target.value || null })
                      }
                      className="h-9 text-xs"
                    >
                      <option value="">No project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="detail-client" className="text-label">
                      Client
                    </label>
                    <Select
                      id="detail-client"
                      value={task.clientId ?? ''}
                      onChange={(event) =>
                        onUpdateTask(task.id, { clientId: event.target.value || null })
                      }
                      className="h-9 text-xs"
                    >
                      <option value="">No client</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {getClientLabel(client)}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 rounded-lg border border-border bg-surface-secondary/70 p-3.5 text-[13px]">
                <div className="flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-brand-blue" />
                  <span className="text-text-secondary">Project</span>
                  <span className="ml-auto font-medium text-foreground">
                    {getProjectName(projects, task.projectId)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-brand-blue" />
                  <span className="text-text-secondary">Client</span>
                  <span className="ml-auto font-medium text-foreground">
                    {getClientName(clients, task.clientId)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-blue" />
                  <span className="text-text-secondary">Start date</span>
                  <span className="ml-auto font-medium text-foreground">
                    {formatDisplayDate(task.startDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-brand-blue" />
                  <span className="text-text-secondary">Due date</span>
                  <span className="ml-auto font-medium text-foreground">
                    {formatDisplayDate(task.dueDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2 border-t border-border pt-2.5 text-meta">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Created {formatDisplayDate(task.createdAt)}</span>
                  <span className="ml-auto">Updated {formatDisplayDate(task.updatedAt)}</span>
                </div>
              </div>

              {onDuplicate || onArchive ? (
                <div className="flex flex-wrap gap-2">
                  {onDuplicate ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onDuplicate(task)}
                    >
                      <Copy className="h-3.5 w-3.5" /> Duplicate
                    </Button>
                  ) : null}
                  {onArchive ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onArchive(task)}
                    >
                      {task.status === 'archived' ? (
                        <>
                          <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </>
                      )}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border p-4">
              <Button onClick={() => onToggleComplete(task.id)} variant="soft" className="flex-1">
                {task.status === 'completed' ? 'Reopen' : 'Complete'}
              </Button>
              <Button onClick={() => onEdit(task)} variant="outline" className="flex-1">
                Edit
              </Button>
              <Button
                onClick={() => onDelete(task)}
                variant="destructive"
                size="icon"
                aria-label="Delete task"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
