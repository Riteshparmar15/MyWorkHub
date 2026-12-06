import { AnimatePresence } from 'framer-motion'
import { TaskCard } from '@/components/tasks/TaskCard'
import { Select } from '@/components/ui/select'
import { statusLabel } from '@/lib/workspace-utils'
import type { Client, Project, Task, TaskStatus } from '@/types'

const columns: TaskStatus[] = ['todo', 'in_progress', 'completed']

type TaskKanbanProps = {
  tasks: Task[]
  projects: Project[]
  clients?: Client[]
  onOpen: (task: Task) => void
  onToggleComplete: (taskId: string) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onMove: (taskId: string, status: TaskStatus) => void
}

export function TaskKanban({
  tasks,
  projects,
  clients = [],
  onOpen,
  onToggleComplete,
  onEdit,
  onDelete,
  onMove,
}: TaskKanbanProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {columns.map((status) => {
        const columnTasks = tasks.filter((task) => task.status === status)
        return (
          <section
            key={status}
            className="rounded-lg border border-border bg-muted/30 p-3"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const taskId = event.dataTransfer.getData('text/task-id')
              if (taskId) onMove(taskId, status)
            }}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-foreground">{statusLabel(status)}</h3>
              <span className="rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
                {columnTasks.length}
              </span>
            </div>
            <div className="min-h-28 space-y-2.5">
              <AnimatePresence mode="popLayout">
                {columnTasks.map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/task-id', task.id)
                      event.dataTransfer.effectAllowed = 'move'
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <TaskCard
                      task={task}
                      projects={projects}
                      clients={clients}
                      onOpen={onOpen}
                      onToggleComplete={onToggleComplete}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      compact
                    />
                    <div className="mt-1.5 flex items-center justify-end gap-2 lg:hidden">
                      <span className="text-[11px] text-muted-foreground">Move to</span>
                      <Select
                        value={task.status}
                        onChange={(event) => onMove(task.id, event.target.value as TaskStatus)}
                        aria-label={`Move ${task.title} to column`}
                        className="h-8 w-auto min-w-[120px] text-xs"
                      >
                        {columns.map((col) => (
                          <option key={col} value={col}>
                            {statusLabel(col)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
              </AnimatePresence>
              {columnTasks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-3 py-8 text-center text-xs text-muted-foreground">
                  Drop tasks here
                </p>
              ) : null}
            </div>
          </section>
        )
      })}
    </div>
  )
}
