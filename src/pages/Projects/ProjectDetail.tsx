import { ArrowLeft, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog'
import { TaskCard } from '@/components/tasks/TaskCard'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Button } from '@/components/ui/button'
import { WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { formatDisplayDate, statusLabel } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Task } from '@/types'

export function ProjectDetailPage() {
  const { projectId } = useParams()
  const {
    projects,
    tasks,
    updateProject,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
  } = useWorkspace()
  const [editOpen, setEditOpen] = useState(false)
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const project = projects.find((item) => item.id === projectId)

  const relatedTasks = useMemo(
    () => tasks.filter((task) => task.projectId === projectId && task.status !== 'archived'),
    [tasks, projectId],
  )

  if (!project) {
    return <Navigate to="/projects" replace />
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 sm:space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/projects">
          <ArrowLeft /> Back to projects
        </Link>
      </Button>

      <PageHeader
        title={project.name}
        description={project.description}
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              Edit project
            </Button>
            <Button
              onClick={() => {
                setEditingTask(null)
                setTaskFormOpen(true)
              }}
            >
              <Plus /> Add task
            </Button>
          </>
        }
      />

      <section className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Status</p>
          <div className="mt-2">
            <StatusBadge label={statusLabel(project.status)} tone="mint" />
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Priority</p>
          <div className="mt-2">
            <PriorityBadge priority={project.priority} />
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Start</p>
          <p className="mt-2 text-sm font-medium text-foreground">
            {formatDisplayDate(project.startDate)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Deadline</p>
          <p className="mt-2 text-sm font-medium text-foreground">
            {formatDisplayDate(project.deadline)}
          </p>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <ProgressBar value={project.progress} showLabel />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            Related tasks ({relatedTasks.length})
          </h2>
        </div>
        {relatedTasks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            No related tasks yet. Add one to start executing.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {relatedTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                projects={projects}
                onOpen={() => {
                  setEditingTask(task)
                  setTaskFormOpen(true)
                }}
                onToggleComplete={(id) => {
                  toggleTaskComplete(id)
                  toast.success('Task updated')
                }}
                onEdit={(item) => {
                  setEditingTask(item)
                  setTaskFormOpen(true)
                }}
                onDelete={(item) => {
                  deleteTask(item.id)
                  toast.success('Task deleted')
                }}
              />
            ))}
          </div>
        )}
      </section>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialProject={project}
        onSubmit={(draft) => {
          updateProject(project.id, draft)
          toast.success('Project saved')
        }}
      />

      <TaskFormDialog
        open={taskFormOpen}
        onOpenChange={setTaskFormOpen}
        projects={projects}
        initialTask={editingTask}
        defaults={{ projectId: project.id, category: project.category }}
        onSubmit={(draft) => {
          if (editingTask) {
            updateTask(editingTask.id, draft)
            toast.success('Task saved')
          } else {
            addTask({ ...draft, projectId: project.id })
            toast.success('Task created')
          }
        }}
      />
    </div>
  )
}
