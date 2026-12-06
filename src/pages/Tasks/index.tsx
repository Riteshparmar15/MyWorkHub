import {
  Archive,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { TaskCalendarView } from '@/components/tasks/TaskCalendarView'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { TaskKanban } from '@/components/tasks/TaskKanban'
import { TaskListView } from '@/components/tasks/TaskListView'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import {
  PRIORITIES,
  TASK_CATEGORIES,
  TASK_STATUSES,
  getClientLabel,
  getClientName,
  getProjectName,
  priorityRank,
  statusLabel,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority, Task, TaskDraft, TaskStatus } from '@/types'

type ViewMode = 'list' | 'kanban' | 'calendar'
type SortMode = 'priority' | 'due' | 'updated' | 'title'
type GroupMode = 'none' | 'client' | 'project'

export function TasksPage() {
  const {
    tasks,
    projects,
    clients,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    bulkUpdateTasks,
    bulkDeleteTasks,
  } = useWorkspace()

  const [view, setView] = useState<ViewMode>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all' | 'active'>('active')
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [projectFilter, setProjectFilter] = useState<string>('all')
  const [clientFilter, setClientFilter] = useState<string>('all')
  const [groupBy, setGroupBy] = useState<GroupMode>('none')
  const [sort, setSort] = useState<SortMode>('priority')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [formDefaults, setFormDefaults] = useState<Partial<TaskDraft> | undefined>(undefined)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const openCreateWithDefaults = useCallback((defaults?: Partial<TaskDraft>) => {
    setEditingTask(null)
    setFormDefaults(defaults)
    setFormOpen(true)
  }, [])

  const openCreate = useCallback(() => {
    const nextDefaults: Partial<TaskDraft> = {}
    if (projectFilter !== 'all' && projectFilter !== 'none') {
      nextDefaults.projectId = projectFilter
    }
    if (clientFilter !== 'all' && clientFilter !== 'none') {
      nextDefaults.clientId = clientFilter
    }
    openCreateWithDefaults(Object.keys(nextDefaults).length ? nextDefaults : undefined)
  }, [clientFilter, openCreateWithDefaults, projectFilter])

  useCreateQueryFlag(openCreate)

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase()
    const next = tasks.filter((task) => {
      if (statusFilter === 'active' && task.status === 'archived') return false
      if (statusFilter !== 'all' && statusFilter !== 'active' && task.status !== statusFilter) {
        return false
      }
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      if (categoryFilter !== 'all' && task.category !== categoryFilter) return false
      if (projectFilter === 'none' && task.projectId !== null) return false
      if (projectFilter !== 'all' && projectFilter !== 'none' && task.projectId !== projectFilter) {
        return false
      }
      if (clientFilter === 'none' && (task.clientId ?? null) !== null) return false
      if (clientFilter !== 'all' && clientFilter !== 'none' && task.clientId !== clientFilter) {
        return false
      }
      if (!query) return true
      return (
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        getProjectName(projects, task.projectId).toLowerCase().includes(query) ||
        (task.clientId ? getClientName(clients, task.clientId).toLowerCase().includes(query) : false)
      )
    })

    next.sort((a, b) => {
      if (sort === 'priority') return priorityRank(a.priority) - priorityRank(b.priority)
      if (sort === 'due') return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
      if (sort === 'title') return a.title.localeCompare(b.title)
      return b.updatedAt.localeCompare(a.updatedAt)
    })

    return next
  }, [
    tasks,
    projects,
    clients,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    projectFilter,
    clientFilter,
    sort,
  ])

  const groupedTasks = useMemo(() => {
    if (groupBy === 'none') return []
    const buckets = new Map<
      string,
      { key: string; label: string; isUnassigned: boolean; tasks: Task[]; defaults: Partial<TaskDraft> }
    >()

    for (const task of filteredTasks) {
      const id = groupBy === 'client' ? (task.clientId ?? null) : task.projectId
      const key = id ?? '__none__'
      let bucket = buckets.get(key)
      if (!bucket) {
        const label =
          groupBy === 'client'
            ? id
              ? getClientName(clients, id)
              : 'No client (shared)'
            : id
              ? getProjectName(projects, id)
              : 'No project'
        const defaults: Partial<TaskDraft> =
          groupBy === 'client'
            ? {
                ...(id ? { clientId: id } : { clientId: null }),
                ...(projectFilter !== 'all' && projectFilter !== 'none'
                  ? { projectId: projectFilter }
                  : {}),
              }
            : {
                ...(id ? { projectId: id } : { projectId: null }),
                ...(clientFilter !== 'all' && clientFilter !== 'none'
                  ? { clientId: clientFilter }
                  : {}),
              }
        bucket = { key, label, isUnassigned: !id, tasks: [], defaults }
        buckets.set(key, bucket)
      }
      bucket.tasks.push(task)
    }

    return Array.from(buckets.values()).sort((a, b) => {
      if (a.isUnassigned !== b.isUnassigned) return a.isUnassigned ? 1 : -1
      return a.label.localeCompare(b.label)
    })
  }, [clientFilter, clients, filteredTasks, groupBy, projectFilter, projects])

  const openEdit = (task: Task) => {
    setEditingTask(task)
    setFormDefaults(undefined)
    setFormOpen(true)
    setDetailOpen(false)
  }

  const openDetail = (task: Task) => {
    setSelectedTaskId(task.id)
    setDetailOpen(true)
  }

  const handleToggleComplete = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId)
    toggleTaskComplete(taskId)
    if (target && target.status !== 'completed') {
      toast.success('Task completed', { description: target.title })
    } else {
      toast.message('Task reopened')
    }
  }

  const handleDuplicate = (task: Task) => {
    const copy = addTask({
      title: `${task.title} (Copy)`,
      description: task.description,
      priority: task.priority,
      status: task.status === 'archived' ? 'todo' : task.status,
      category: task.category,
      projectId: task.projectId,
      clientId: task.clientId ?? null,
      dueDate: task.dueDate,
      startDate: task.startDate,
      myDay: task.myDay,
    })
    toast.success('Task duplicated', { description: copy.title })
  }

  const handleArchiveToggle = (task: Task) => {
    if (task.status === 'archived') {
      updateTask(task.id, { status: 'todo' })
      toast.success('Task restored')
    } else {
      updateTask(task.id, { status: 'archived' })
      toast.message('Task archived')
    }
  }

  const visibleIds = useMemo(() => filteredTasks.map((t) => t.id), [filteredTasks])

  const toggleSelect = (taskId: string) => {
    setSelectedIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    )
  }

  const toggleSelectAll = () => {
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Tasks"
        description="Manage every task across office, freelance, learning, and personal work."
        badge={`${filteredTasks.length} shown`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-border bg-card p-0.5">
              <Button
                type="button"
                variant={view === 'list' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List className="h-4 w-4" /> List
              </Button>
              <Button
                type="button"
                variant={view === 'kanban' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('kanban')}
              >
                <LayoutGrid className="h-4 w-4" /> Board
              </Button>
              <Button
                type="button"
                variant={view === 'calendar' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('calendar')}
              >
                <CalendarDays className="h-4 w-4" /> Calendar
              </Button>
            </div>
            <Button type="button" variant="mint" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New task
            </Button>
          </div>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search tasks...">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as TaskStatus | 'all' | 'active')}
          className="h-9 w-full sm:w-auto sm:min-w-[130px]"
          aria-label="Filter by status"
        >
          <option value="active">Active (no archive)</option>
          <option value="all">All statuses</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </Select>
        <Select
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value as Priority | 'all')}
          className="h-9 w-full sm:w-auto sm:min-w-[120px]"
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority.charAt(0).toUpperCase() + priority.slice(1)}
            </option>
          ))}
        </Select>
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="h-9 w-full sm:w-auto sm:min-w-[130px]"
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
          value={projectFilter}
          onChange={(event) => setProjectFilter(event.target.value)}
          className="h-9 w-full sm:w-auto sm:min-w-[140px]"
          aria-label="Filter by project"
        >
          <option value="all">All projects</option>
          <option value="none">No project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </Select>
        <Select
          value={clientFilter}
          onChange={(event) => setClientFilter(event.target.value)}
          className="h-9 w-full sm:w-auto sm:min-w-[140px]"
          aria-label="Filter by client"
        >
          <option value="all">All clients</option>
          <option value="none">No client (shared)</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {getClientLabel(client)}
            </option>
          ))}
        </Select>
        {view === 'list' ? (
          <Select
            value={groupBy}
            onChange={(event) => setGroupBy(event.target.value as GroupMode)}
            className="h-9 w-full sm:w-auto sm:min-w-[135px]"
            aria-label="Group tasks"
          >
            <option value="none">Group: None</option>
            <option value="client">Group: Client</option>
            <option value="project">Group: Project</option>
          </Select>
        ) : null}
        <Select
          value={sort}
          onChange={(event) => setSort(event.target.value as SortMode)}
          className="h-9 w-full sm:w-auto sm:min-w-[135px]"
          aria-label="Sort tasks"
        >
          <option value="priority">Sort: Priority</option>
          <option value="due">Sort: Due date</option>
          <option value="updated">Sort: Updated</option>
          <option value="title">Sort: Title</option>
        </Select>
      </FilterBar>

      {view === 'list' && selectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2.5 shadow-card">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{selectedIds.length} selected</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={() => {
                bulkUpdateTasks(selectedIds, { status: 'completed' })
                toast.success(`Completed ${selectedIds.length} tasks`)
                setSelectedIds([])
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Complete
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                bulkUpdateTasks(selectedIds, { status: 'archived' })
                toast.message(`Archived ${selectedIds.length} tasks`)
                setSelectedIds([])
              }}
            >
              <Archive className="h-3.5 w-3.5" /> Archive
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      ) : null}

      {filteredTasks.length === 0 && view !== 'calendar' ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match"
          description="Try clearing filters or create a new task to get moving."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create task
            </Button>
          }
        />
      ) : view === 'list' && groupBy !== 'none' ? (
        <div className="space-y-4">
          {groupedTasks.map((group) => (
            <section key={group.key} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  {groupBy === 'client' ? (
                    <Briefcase className="h-4 w-4 text-brand-blue" />
                  ) : (
                    <FolderKanban className="h-4 w-4 text-brand-blue" />
                  )}
                  <h2 className="text-section-title text-foreground">{group.label}</h2>
                  <Badge variant="outline">{group.tasks.length}</Badge>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => openCreateWithDefaults(group.defaults)}
                >
                  <Plus className="h-3.5 w-3.5" /> Add task
                </Button>
              </div>
              <TaskListView
                tasks={group.tasks}
                projects={projects}
                clients={clients}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
                onToggleSelectAll={() => {
                  const groupIds = group.tasks.map((t) => t.id)
                  const allGroupSelected =
                    groupIds.length > 0 && groupIds.every((id) => selectedIds.includes(id))
                  if (allGroupSelected) {
                    setSelectedIds((prev) => prev.filter((id) => !groupIds.includes(id)))
                  } else {
                    setSelectedIds((prev) => Array.from(new Set([...prev, ...groupIds])))
                  }
                }}
                onOpen={openDetail}
                onToggleComplete={handleToggleComplete}
                onEdit={openEdit}
                onDuplicate={handleDuplicate}
                onArchive={handleArchiveToggle}
                onDelete={setDeletingTask}
              />
            </section>
          ))}
        </div>
      ) : view === 'list' ? (
        <TaskListView
          tasks={filteredTasks}
          projects={projects}
          clients={clients}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          onOpen={openDetail}
          onToggleComplete={handleToggleComplete}
          onEdit={openEdit}
          onDuplicate={handleDuplicate}
          onArchive={handleArchiveToggle}
          onDelete={setDeletingTask}
        />
      ) : view === 'kanban' ? (
        <TaskKanban
          tasks={filteredTasks.filter((task) => task.status !== 'archived')}
          projects={projects}
          clients={clients}
          onOpen={openDetail}
          onToggleComplete={handleToggleComplete}
          onEdit={openEdit}
          onDelete={setDeletingTask}
          onMove={(taskId, status) => {
            updateTask(taskId, { status })
            toast.message('Moved on board', {
              description: `Status set to ${statusLabel(status)}`,
            })
          }}
        />
      ) : (
        <TaskCalendarView
          tasks={filteredTasks}
          onOpenTask={openDetail}
          onCreateOnDate={(date) => {
            setEditingTask(null)
            setFormDefaults({ dueDate: date, startDate: date })
            setFormOpen(true)
          }}
        />
      )}

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        clients={clients}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={openEdit}
        onToggleComplete={handleToggleComplete}
        onDelete={setDeletingTask}
        onUpdateTask={(taskId, patch) => {
          updateTask(taskId, patch)
          toast.message('Task updated')
        }}
        onDuplicate={handleDuplicate}
        onArchive={handleArchiveToggle}
      />

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        clients={clients}
        initialTask={editingTask}
        defaults={formDefaults}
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
          setSelectedIds((prev) => prev.filter((id) => id !== deletingTask.id))
          setDetailOpen(false)
          toast.success('Task deleted')
          setDeletingTask(null)
        }}
      />

      <ConfirmationDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selectedIds.length} selected tasks?`}
        description="This permanently removes all selected tasks from your workspace."
        confirmLabel="Delete selected"
        destructive
        onConfirm={() => {
          bulkDeleteTasks(selectedIds)
          toast.success(`Deleted ${selectedIds.length} tasks`)
          setSelectedIds([])
        }}
      />
    </div>
  )
}
