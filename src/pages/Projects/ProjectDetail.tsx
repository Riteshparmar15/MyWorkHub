import {
  Activity,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Circle,
  Link2,
  NotebookPen,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { formatRelativeTime } from '@/lib/dashboard-utils'
import { cn } from '@/lib/utils'
import {
  PROJECT_STATUSES,
  formatDisplayDate,
  formatShortDate,
  getClientLabel,
  getClientName,
  getTaskProgress,
  priorityRank,
  statusLabel,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { ProjectStatus, Task } from '@/types'

type ProjectTab = 'overview' | 'tasks' | 'timeline' | 'resources' | 'activity'

const TABS: { id: ProjectTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'resources', label: 'Notes & resources' },
  { id: 'activity', label: 'Activity' },
]

export function ProjectDetailPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const {
    projects,
    tasks,
    clients,
    notes,
    journalEntries,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
  } = useWorkspace()

  const [activeTab, setActiveTab] = useState<ProjectTab>('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false)
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [linkTaskId, setLinkTaskId] = useState('')
  const [clientFilter, setClientFilter] = useState<'all' | 'shared' | string>('all')

  const project = projects.find((item) => item.id === projectId)

  const relatedTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.projectId === projectId && task.status !== 'archived')
        .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority)),
    [tasks, projectId],
  )

  const linkableTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.projectId !== projectId && task.status !== 'archived',
      ),
    [tasks, projectId],
  )

  const linkedClients = useMemo(
    () => clients.filter((client) => projectId && client.projectIds.includes(projectId)),
    [clients, projectId],
  )

  const projectClients = useMemo(() => {
    const map = new Map<string, (typeof clients)[number]>()
    for (const client of linkedClients) map.set(client.id, client)
    for (const task of relatedTasks) {
      if (!task.clientId || map.has(task.clientId)) continue
      const found = clients.find((c) => c.id === task.clientId)
      if (found) map.set(found.id, found)
    }
    return Array.from(map.values())
  }, [clients, linkedClients, relatedTasks])

  const selectedClientId =
    clientFilter !== 'all' && clientFilter !== 'shared' ? clientFilter : null

  const activeClientObj = useMemo(
    () => (selectedClientId ? projectClients.find((c) => c.id === selectedClientId) ?? null : null),
    [projectClients, selectedClientId],
  )

  const filteredProjectTasks = useMemo(() => {
    if (clientFilter === 'all') return relatedTasks
    if (clientFilter === 'shared') return relatedTasks.filter((task) => !task.clientId)
    return relatedTasks.filter((task) => task.clientId === clientFilter)
  }, [clientFilter, relatedTasks])

  const sharedTaskCount = useMemo(
    () => relatedTasks.filter((task) => !task.clientId).length,
    [relatedTasks],
  )

  const linkedJournal = useMemo(
    () =>
      journalEntries
        .filter((entry) => entry.projectId === projectId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [journalEntries, projectId],
  )

  const relatedNotes = useMemo(() => {
    if (!project) return []
    const needle = project.name.toLowerCase()
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(needle) ||
        note.content.toLowerCase().includes(needle) ||
        note.tags.some((tag) => needle.includes(tag.toLowerCase())),
    )
  }, [notes, project])

  const calculatedProgress = useMemo(() => getTaskProgress(relatedTasks), [relatedTasks])
  const completedCount = relatedTasks.filter((t) => t.status === 'completed').length
  const priorityTasks = relatedTasks.filter(
    (t) => t.status !== 'completed' && (t.priority === 'urgent' || t.priority === 'high'),
  )

  const timelineItems = useMemo(() => {
    if (!project) return []
    const items: { id: string; date: string; label: string; kind: string; completed?: boolean }[] = []
    if (project.startDate) {
      items.push({
        id: 'proj-start',
        date: project.startDate,
        label: 'Project start',
        kind: 'Project',
      })
    }
    for (const task of relatedTasks) {
      if (task.dueDate) {
        items.push({
          id: `task-due-${task.id}`,
          date: task.dueDate,
          label: task.title,
          kind: 'Task due',
          completed: task.status === 'completed',
        })
      }
    }
    if (project.deadline) {
      items.push({
        id: 'proj-deadline',
        date: project.deadline,
        label: 'Project deadline',
        kind: 'Deadline',
      })
    }
    return items.sort((a, b) => a.date.localeCompare(b.date))
  }, [project, relatedTasks])

  const activityItems = useMemo(() => {
    if (!project) return []
    const items: { id: string; title: string; detail: string; timestamp: string }[] = [
      {
        id: `proj-upd-${project.id}`,
        title: `Project "${project.name}" updated`,
        detail: `Status: ${statusLabel(project.status)}`,
        timestamp: project.updatedAt,
      },
    ]
    for (const task of relatedTasks) {
      items.push({
        id: `task-act-${task.id}`,
        title: task.status === 'completed' ? `Completed "${task.title}"` : `Task "${task.title}"`,
        detail: `${statusLabel(task.status)} · ${task.priority}`,
        timestamp: task.updatedAt,
      })
    }
    for (const entry of linkedJournal) {
      items.push({
        id: `jour-act-${entry.id}`,
        title: entry.workDescription,
        detail: `Work journal · ${entry.timeSpentMinutes} min`,
        timestamp: entry.updatedAt,
      })
    }
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  }, [project, relatedTasks, linkedJournal])

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  if (!project) {
    return <Navigate to="/projects" replace />
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link to="/projects">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
      </Button>

      <PageHeader
        title={project.name}
        description={project.description || 'No project objective set.'}
        badge={project.category}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={project.status}
              onChange={(event) => {
                updateProject(project.id, { status: event.target.value as ProjectStatus })
                toast.success('Project status updated')
              }}
              aria-label="Project status"
              className="h-9 w-auto min-w-[130px]"
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </Select>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const nextStatus = project.status === 'archived' ? 'active' : 'archived'
                updateProject(project.id, { status: nextStatus })
                toast.message(nextStatus === 'archived' ? 'Project archived' : 'Project restored')
              }}
            >
              {project.status === 'archived' ? (
                <>
                  <ArchiveRestore className="h-4 w-4" /> Restore
                </>
              ) : (
                <>
                  <Archive className="h-4 w-4" /> Archive
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon-sm"
              aria-label="Delete project"
              onClick={() => setDeleteProjectOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="mint"
              size="sm"
              onClick={() => {
                setEditingTask(null)
                setTaskFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> Add task
            </Button>
          </div>
        }
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Project workspace sections"
        className="flex gap-1 overflow-x-auto border-b border-border pb-2"
      >
        {TABS.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            variant={activeTab === tab.id ? 'soft' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.id === 'tasks' ? (
              <Badge variant="outline" className="ml-1">
                {relatedTasks.length}
              </Badge>
            ) : null}
          </Button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' ? (
        <div className="space-y-4">
          <section className="grid gap-4 rounded-lg border border-border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-label">Status</p>
              <div className="mt-2">
                <StatusBadge label={statusLabel(project.status)} tone="mint" />
              </div>
            </div>
            <div>
              <p className="text-label">Priority</p>
              <div className="mt-2">
                <PriorityBadge priority={project.priority} />
              </div>
            </div>
            <div>
              <p className="text-label">Start date</p>
              <p className="mt-2 text-body font-medium text-foreground">
                {formatDisplayDate(project.startDate)}
              </p>
            </div>
            <div>
              <p className="text-label">Deadline</p>
              <p className="mt-2 text-body font-medium text-foreground">
                {formatDisplayDate(project.deadline)}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <div className="mb-1 flex items-center justify-between text-meta">
                <span>Calculated from {relatedTasks.length} linked tasks ({completedCount} completed)</span>
              </div>
              <ProgressBar value={calculatedProgress} showLabel />
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-section-title text-foreground">Priority tasks</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('tasks')}
                >
                  All tasks
                </Button>
              </div>
              {priorityTasks.length === 0 ? (
                <p className="text-meta">No high or urgent open tasks linked to this project.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {priorityTasks.slice(0, 5).map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTaskId(task.id)
                          setDetailOpen(true)
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-[13px] font-medium text-foreground hover:text-brand-blue">
                          {task.title}
                        </p>
                        {task.clientId ? (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-brand-blue">
                            <Briefcase className="h-3 w-3" />
                            {getClientName(clients, task.clientId)}
                          </p>
                        ) : null}
                      </button>
                      <PriorityBadge priority={task.priority} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <h2 className="text-section-title text-foreground">Linked client &amp; recent activity</h2>
              <div className="mt-3 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-label">Linked clients</p>
                    <Link to="/business" className="text-[11px] text-brand-blue hover:underline">
                      Manage clients
                    </Link>
                  </div>
                  {projectClients.length === 0 ? (
                    <p className="mt-1.5 text-meta">No client linked to this project.</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {projectClients.map((client) => {
                        const count = relatedTasks.filter((t) => t.clientId === client.id).length
                        return (
                          <button
                            key={client.id}
                            type="button"
                            onClick={() => {
                              setClientFilter(client.id)
                              setActiveTab('tasks')
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-secondary px-3 py-1.5 text-[13px] font-medium text-foreground transition-ui hover:border-brand-blue/40 hover:bg-hover"
                          >
                            <Briefcase className="h-3.5 w-3.5 text-brand-blue" />
                            <span>{getClientLabel(client)}</span>
                            <Badge variant="outline" className="ml-0.5 text-[10px]">
                              {count}
                            </Badge>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-label">Recent activity</p>
                  <ul className="mt-2 divide-y divide-border">
                    {activityItems.slice(0, 3).map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="truncate text-[13px] text-foreground">{item.title}</span>
                        <span className="shrink-0 text-meta">{formatRelativeTime(item.timestamp)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {/* Tasks Tab */}
      {activeTab === 'tasks' ? (
        <section className="space-y-4">
          {projectClients.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3 shadow-card">
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={clientFilter === 'all' ? 'soft' : 'ghost'}
                  onClick={() => setClientFilter('all')}
                >
                  All
                  <Badge variant="outline" className="ml-1">
                    {relatedTasks.length}
                  </Badge>
                </Button>
                {projectClients.map((client) => {
                  const count = relatedTasks.filter((t) => t.clientId === client.id).length
                  return (
                    <Button
                      key={client.id}
                      type="button"
                      size="sm"
                      variant={clientFilter === client.id ? 'soft' : 'ghost'}
                      onClick={() => setClientFilter(client.id)}
                    >
                      <Briefcase className="h-3.5 w-3.5 text-brand-blue" />
                      {getClientLabel(client)}
                      <Badge variant="outline" className="ml-1">
                        {count}
                      </Badge>
                    </Button>
                  )
                })}
                <Button
                  type="button"
                  size="sm"
                  variant={clientFilter === 'shared' ? 'soft' : 'ghost'}
                  onClick={() => setClientFilter('shared')}
                >
                  Shared / No client
                  <Badge variant="outline" className="ml-1">
                    {sharedTaskCount}
                  </Badge>
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="mint"
                onClick={() => {
                  setEditingTask(null)
                  setTaskFormOpen(true)
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {activeClientObj ? `Add task for ${getClientLabel(activeClientObj)}` : 'Add task'}
              </Button>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center">
            <Select
              value={linkTaskId}
              onChange={(event) => setLinkTaskId(event.target.value)}
              aria-label="Select existing task to link"
              className="flex-1"
            >
              <option value="">Link an existing task to this project...</option>
              {linkableTasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </Select>
            <Button
              type="button"
              variant="outline"
              disabled={!linkTaskId}
              onClick={() => {
                if (!linkTaskId) return
                updateTask(linkTaskId, {
                  projectId: project.id,
                  ...(selectedClientId ? { clientId: selectedClientId } : {}),
                })
                setLinkTaskId('')
                toast.success('Task linked to project')
              }}
            >
              <Link2 className="h-4 w-4" /> Link task
            </Button>
          </div>

          {filteredProjectTasks.length === 0 ? (
            <EmptyState
              icon={Plus}
              title={
                activeClientObj
                  ? `No tasks yet for ${getClientLabel(activeClientObj)}`
                  : clientFilter === 'shared'
                    ? 'No shared tasks yet'
                    : 'No linked tasks yet'
              }
              description={
                activeClientObj
                  ? `Add a dedicated task for ${getClientLabel(activeClientObj)} inside ${project.name}.`
                  : 'Add a new task or link an existing task above to calculate project progress.'
              }
              action={
                <Button
                  onClick={() => {
                    setEditingTask(null)
                    setTaskFormOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4" />
                  {activeClientObj ? `Add task for ${getClientLabel(activeClientObj)}` : 'Add task'}
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-card shadow-card">
              {filteredProjectTasks.map((task) => {
                const completed = task.status === 'completed'
                return (
                  <li key={task.id} className="flex items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        toggleTaskComplete(task.id)
                        toast.success('Task updated')
                      }}
                      className="shrink-0 text-muted-foreground transition-ui hover:text-brand-teal"
                      aria-label={completed ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
                    >
                      {completed ? (
                        <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id)
                        setDetailOpen(true)
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={cn(
                          'truncate text-[13px] font-medium text-foreground hover:text-brand-blue',
                          completed && 'line-through opacity-70',
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-meta">
                        <span>
                          {statusLabel(task.status)} · Due {formatShortDate(task.dueDate)}
                        </span>
                        {task.clientId ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-medium text-brand-blue">
                            <Briefcase className="h-3 w-3" />
                            {getClientName(clients, task.clientId)}
                          </span>
                        ) : null}
                      </div>
                    </button>
                    <PriorityBadge priority={task.priority} />
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : null}

      {/* Timeline Tab */}
      {activeTab === 'timeline' ? (
        <section className="rounded-lg border border-border bg-card p-5 shadow-card">
          <h2 className="text-section-title text-foreground">Project timeline</h2>
          <p className="mt-0.5 text-meta">Chronological dates from project and linked tasks</p>

          {timelineItems.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No dated items"
              description="Add a start date, deadline, or task due dates to populate the timeline."
              className="mt-4 py-8"
            />
          ) : (
            <ol className="relative mt-5 space-y-4 border-l border-border pl-5">
              {timelineItems.map((item) => (
                <li key={item.id} className="relative">
                  <span
                    className={cn(
                      'absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 bg-card',
                      item.completed ? 'border-brand-teal' : 'border-brand-blue',
                    )}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p
                        className={cn(
                          'text-[13px] font-medium text-foreground',
                          item.completed && 'line-through opacity-70',
                        )}
                      >
                        {item.label}
                      </p>
                      <p className="text-meta">{item.kind}</p>
                    </div>
                    <Badge variant="outline">{formatDisplayDate(item.date)}</Badge>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}

      {/* Notes & Resources Tab */}
      {activeTab === 'resources' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-section-title text-foreground">Linked journal logs</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/journal">Open Journal</Link>
              </Button>
            </div>
            {linkedJournal.length === 0 ? (
              <p className="text-meta">No work journal entries linked to this project yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {linkedJournal.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-md border border-border bg-surface-secondary/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-meta">
                      <span>{formatDisplayDate(entry.date)}</span>
                      <span>{entry.timeSpentMinutes} min</span>
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-foreground">
                      {entry.workDescription}
                    </p>
                    {entry.notes ? <p className="mt-1 text-meta">{entry.notes}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-section-title text-foreground">Related notes</h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/notes">Open Notes</Link>
              </Button>
            </div>
            {relatedNotes.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="No matching notes"
                description={`Notes mentioning "${project.name}" will appear here.`}
                className="py-8"
              />
            ) : (
              <ul className="space-y-2.5">
                {relatedNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-md border border-border bg-surface-secondary/60 p-3"
                  >
                    <p className="text-[13px] font-medium text-foreground">{note.title}</p>
                    <p className="mt-1 line-clamp-2 text-meta">{note.content || 'Empty note'}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {/* Activity Tab */}
      {activeTab === 'activity' ? (
        <section className="rounded-lg border border-border bg-card p-5 shadow-card">
          <h2 className="text-section-title text-foreground">Project activity</h2>
          <p className="mt-0.5 text-meta">Recent updates from this project, linked tasks, and logs</p>
          {activityItems.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Updates to this project and its tasks will appear here."
              className="mt-4 py-8"
            />
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {activityItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{item.title}</p>
                    <p className="text-meta">{item.detail}</p>
                  </div>
                  <span className="shrink-0 text-meta">{formatRelativeTime(item.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialProject={project}
        onSubmit={(draft) => {
          updateProject(project.id, draft)
          toast.success('Project saved')
        }}
      />

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        clients={clients}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(task) => {
          setEditingTask(task)
          setDetailOpen(false)
          setTaskFormOpen(true)
        }}
        onToggleComplete={(id) => {
          toggleTaskComplete(id)
          toast.success('Task updated')
        }}
        onDelete={setDeletingTask}
        onUpdateTask={(taskId, patch) => {
          updateTask(taskId, patch)
          toast.message('Task updated')
        }}
      />

      <TaskFormDialog
        open={taskFormOpen}
        onOpenChange={setTaskFormOpen}
        projects={projects}
        clients={clients}
        initialTask={editingTask}
        defaults={{
          projectId: project.id,
          clientId: selectedClientId ?? undefined,
          category: project.category,
        }}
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

      <ConfirmationDialog
        open={Boolean(deletingTask)}
        onOpenChange={(open) => !open && setDeletingTask(null)}
        title="Delete task?"
        description="This removes the task from your workspace."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingTask) return
          deleteTask(deletingTask.id)
          setDetailOpen(false)
          setDeletingTask(null)
          toast.success('Task deleted')
        }}
      />

      <ConfirmationDialog
        open={deleteProjectOpen}
        onOpenChange={setDeleteProjectOpen}
        title="Delete project?"
        description="Related tasks will keep their content but lose this project link."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          deleteProject(project.id)
          toast.success('Project deleted')
          navigate('/projects', { replace: true })
        }}
      />
    </div>
  )
}
