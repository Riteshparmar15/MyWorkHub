import { AnimatePresence } from 'framer-motion'
import { CheckSquare, LayoutGrid, List, Plus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { TaskCard } from '@/components/tasks/TaskCard'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { TaskKanban } from '@/components/tasks/TaskKanban'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import {
  PRIORITIES,
  TASK_CATEGORIES,
  TASK_STATUSES,
  priorityRank,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority, Task, TaskStatus } from '@/types'

type ViewMode = 'list' | 'kanban'
type SortMode = 'priority' | 'due' | 'updated' | 'title'

export function TasksPage() {
  const { tasks, projects, addTask, updateTask, deleteTask, toggleTaskComplete } = useWorkspace()
  const [view, setView] = useState<ViewMode>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [sort, setSort] = useState<SortMode>('priority')
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const openCreate = useCallback(() => {
    setEditingTask(null)
    setFormOpen(true)
  }, [])

  useCreateQueryFlag(openCreate)

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase()
    const next = tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      if (categoryFilter !== 'all' && task.category !== categoryFilter) return false
      if (!query) return true
      return (
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query)
      )
    })

    next.sort((a, b) => {
      if (sort === 'priority') return priorityRank(a.priority) - priorityRank(b.priority)
      if (sort === 'due') return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
      if (sort === 'title') return a.title.localeCompare(b.title)
      return b.updatedAt.localeCompare(a.updatedAt)
    })

    return next
  }, [tasks, search, statusFilter, priorityFilter, categoryFilter, sort])

  const openEdit = (task: Task) => {
    setEditingTask(task)
    setFormOpen(true)
    setDetailOpen(false)
  }

  const openDetail = (task: Task) => {
    setSelectedTask(task)
    setDetailOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Tasks"
        description="Manage every task across office, freelance, learning, and personal work."
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <>
            <div className="flex rounded-xl border border-border bg-card p-1">
              <Button
                variant={view === 'list' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List /> List
              </Button>
              <Button
                variant={view === 'kanban' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('kanban')}
              >
                <LayoutGrid /> Board
              </Button>
            </div>
            <Button onClick={openCreate}>
              <Plus /> New task
            </Button>
          </>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search tasks...">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as TaskStatus | 'all')}
          className="w-auto min-w-36"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
            </option>
          ))}
        </Select>
        <Select
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value as Priority | 'all')}
          className="w-auto min-w-36"
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </Select>
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-auto min-w-36"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {TASK_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <Select
          value={sort}
          onChange={(event) => setSort(event.target.value as SortMode)}
          className="w-auto min-w-36"
          aria-label="Sort tasks"
        >
          <option value="priority">Sort: Priority</option>
          <option value="due">Sort: Due date</option>
          <option value="updated">Sort: Updated</option>
          <option value="title">Sort: Title</option>
        </Select>
        <Badge variant="outline">{filteredTasks.length} shown</Badge>
      </FilterBar>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match"
          description="Try clearing filters or create a new task to get moving."
          action={
            <Button onClick={openCreate}>
              <Plus /> Create task
            </Button>
          }
        />
      ) : view === 'list' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                projects={projects}
                onOpen={openDetail}
                onToggleComplete={(id) => {
                  toggleTaskComplete(id)
                  toast.success('Task updated')
                }}
                onEdit={openEdit}
                onDelete={setDeletingTask}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <TaskKanban
          tasks={filteredTasks.filter((task) => task.status !== 'archived')}
          projects={projects}
          onOpen={openDetail}
          onToggleComplete={(id) => {
            toggleTaskComplete(id)
            toast.success('Task updated')
          }}
          onEdit={openEdit}
          onDelete={setDeletingTask}
          onMove={(taskId, status) => {
            updateTask(taskId, { status })
            toast.message('Moved on board', { description: `Status set to ${status.replace('_', ' ')}` })
          }}
        />
      )}

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={openEdit}
        onToggleComplete={(id) => {
          toggleTaskComplete(id)
          toast.success('Task updated')
        }}
        onDelete={setDeletingTask}
      />

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        initialTask={editingTask}
        onSubmit={(draft) => {
          if (editingTask) {
            updateTask(editingTask.id, draft)
            toast.success('Task saved')
          } else {
            addTask(draft)
            toast.success('Task created')
          }
        }}
      />

      <ConfirmationDialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => !open && setDeletingTask(null)}
        title="Delete task?"
        description="This removes the task from your workspace. You can recreate it later if needed."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingTask) return
          deleteTask(deletingTask.id)
          setDetailOpen(false)
          toast.success('Task deleted')
          setDeletingTask(null)
        }}
      />
    </div>
  )
}
