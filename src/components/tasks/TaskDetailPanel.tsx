import { Calendar, FolderKanban, X } from 'lucide-react'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { formatDisplayDate, getProjectName, statusLabel } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type TaskDetailPanelProps = {
  task: Task | null
  projects: Project[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: (task: Task) => void
  onToggleComplete: (taskId: string) => void
  onDelete: (task: Task) => void
}

export function TaskDetailPanel({
  task,
  projects,
  open,
  onOpenChange,
  onEdit,
  onToggleComplete,
  onDelete,
}: TaskDetailPanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-md p-0 sm:max-w-md">
        {task ? (
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b border-border p-5 pr-12">
              <SheetTitle className="text-left text-lg leading-snug">{task.title}</SheetTitle>
              <div className="mt-3 flex flex-wrap gap-2">
                <PriorityBadge priority={task.priority} />
                <StatusBadge label={statusLabel(task.status)} tone="mint" />
                <StatusBadge label={task.category} tone="info" />
              </div>
            </SheetHeader>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Description
                </p>
                <p className="mt-2 text-sm leading-relaxed text-foreground">
                  {task.description || 'No description yet.'}
                </p>
              </div>

              <div className="grid gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
                <div className="flex items-center gap-2 text-sm">
                  <FolderKanban className="h-4 w-4 text-primary" />
                  <span className="text-muted-foreground">Project</span>
                  <span className="ml-auto font-medium text-foreground">
                    {getProjectName(projects, task.projectId)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-muted-foreground">Start</span>
                  <span className="ml-auto font-medium text-foreground">
                    {formatDisplayDate(task.startDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-muted-foreground">Due</span>
                  <span className="ml-auto font-medium text-foreground">
                    {formatDisplayDate(task.dueDate)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border p-4">
              <Button onClick={() => onToggleComplete(task.id)} variant="soft" className="flex-1">
                {task.status === 'completed' ? 'Reopen' : 'Complete'}
              </Button>
              <Button onClick={() => onEdit(task)} variant="outline" className="flex-1">
                Edit
              </Button>
              <Button onClick={() => onDelete(task)} variant="destructive" size="icon" aria-label="Delete task">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
