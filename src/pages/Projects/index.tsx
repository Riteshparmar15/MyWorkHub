import {
  Archive,
  ArchiveRestore,
  Briefcase,
  FolderKanban,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ProjectCard } from '@/components/projects/ProjectCard'
import { ProjectFormDialog } from '@/components/projects/ProjectFormDialog'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select } from '@/components/ui/select'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import {
  PROJECT_STATUSES,
  TASK_CATEGORIES,
  formatShortDate,
  getTaskProgress,
  statusLabel,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Project, ProjectStatus } from '@/types'

type ViewMode = 'grid' | 'list'

export function ProjectsPage() {
  const { projects, tasks, clients, addProject, updateProject, deleteProject } = useWorkspace()
  const [view, setView] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all' | 'active_all'>('active_all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [deletingProject, setDeletingProject] = useState<Project | null>(null)

  const openCreate = useCallback(() => {
    setEditingProject(null)
    setFormOpen(true)
  }, [])

  useCreateQueryFlag(openCreate)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return projects.filter((project) => {
      if (statusFilter === 'active_all' && project.status === 'archived') return false
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'active_all' &&
        project.status !== statusFilter
      ) {
        return false
      }
      if (categoryFilter !== 'all' && project.category !== categoryFilter) return false
      if (!query) return true
      return (
        project.name.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query)
      )
    })
  }, [projects, search, statusFilter, categoryFilter])

  const getProjectStats = (projectId: string) => {
    const linked = tasks.filter(
      (task) => task.projectId === projectId && task.status !== 'archived',
    )
    const client = clients.find((c) => c.projectIds.includes(projectId))
    return {
      taskCount: linked.length,
      progress: getTaskProgress(linked),
      clientName: client ? client.businessName || client.name : null,
    }
  }

  const handleArchiveToggle = (project: Project) => {
    if (project.status === 'archived') {
      updateProject(project.id, { status: 'active' })
      toast.success('Project restored')
    } else {
      updateProject(project.id, { status: 'archived' })
      toast.message('Project archived')
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Projects"
        description="Track initiatives, linked tasks, clients, and deadlines across every workstream."
        badge={`${filtered.length} shown`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-border bg-card p-0.5">
              <Button
                type="button"
                variant={view === 'grid' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('grid')}
              >
                <LayoutGrid className="h-4 w-4" /> Grid
              </Button>
              <Button
                type="button"
                variant={view === 'list' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List className="h-4 w-4" /> List
              </Button>
            </div>
            <Button type="button" variant="mint" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New project
            </Button>
          </div>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search projects...">
        <Select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as ProjectStatus | 'all' | 'active_all')
          }
          className="h-9 w-full sm:w-auto sm:min-w-[140px]"
          aria-label="Filter by status"
        >
          <option value="active_all">Active (no archive)</option>
          <option value="all">All statuses</option>
          {PROJECT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </Select>
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="h-9 w-full sm:w-auto sm:min-w-[135px]"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {TASK_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a project to group related tasks and deadlines."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create project
            </Button>
          }
        />
      ) : view === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const stats = getProjectStats(project.id)
            return (
              <ProjectCard
                key={project.id}
                project={project}
                progress={stats.progress}
                taskCount={stats.taskCount}
                clientName={stats.clientName}
                onEdit={(item) => {
                  setEditingProject(item)
                  setFormOpen(true)
                }}
                onArchive={handleArchiveToggle}
                onDelete={setDeletingProject}
              />
            )
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
          <div className="hidden grid-cols-[minmax(0,1.5fr)_110px_95px_140px_110px_36px] items-center gap-3 border-b border-border bg-surface-secondary px-4 py-2.5 text-label md:grid">
            <span>Project</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Progress</span>
            <span>Deadline</span>
            <span className="sr-only">Actions</span>
          </div>
          <ul className="divide-y divide-border">
            {filtered.map((project) => {
              const stats = getProjectStats(project.id)
              return (
                <li
                  key={project.id}
                  className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-3 px-4 py-3.5 transition-ui hover:bg-hover/40 md:grid-cols-[minmax(0,1.5fr)_110px_95px_140px_110px_36px]"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${project.id}`}
                      className="block truncate text-[13px] font-semibold text-foreground hover:text-brand-blue"
                    >
                      {project.name}
                    </Link>
                    {project.description ? (
                      <p className="mt-0.5 truncate text-meta">{project.description}</p>
                    ) : null}
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
                      <span>{project.category}</span>
                      <span>·</span>
                      <span>
                        {stats.taskCount} {stats.taskCount === 1 ? 'task' : 'tasks'}
                      </span>
                      {stats.clientName ? (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-foreground">
                            <Briefcase className="h-3 w-3 text-brand-blue" />
                            {stats.clientName}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="hidden md:block">
                    <StatusBadge
                      label={statusLabel(project.status)}
                      tone={project.status === 'active' ? 'mint' : 'default'}
                    />
                  </div>
                  <div className="hidden md:block">
                    <PriorityBadge priority={project.priority} />
                  </div>
                  <div className="hidden md:block">
                    <ProgressBar value={stats.progress} showLabel />
                  </div>
                  <span className="hidden text-meta md:block">
                    {formatShortDate(project.deadline)}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${project.name}`}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link to={`/projects/${project.id}`}>Open workspace</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingProject(project)
                          setFormOpen(true)
                        }}
                      >
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleArchiveToggle(project)}>
                        {project.status === 'archived' ? (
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
                        onClick={() => setDeletingProject(project)}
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
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        initialProject={editingProject}
        onSubmit={(draft) => {
          if (editingProject) {
            updateProject(editingProject.id, draft)
            toast.success('Project saved')
          } else {
            addProject(draft)
            toast.success('Project created')
          }
        }}
      />

      <ConfirmationDialog
        open={Boolean(deletingProject)}
        onOpenChange={(open) => !open && setDeletingProject(null)}
        title="Delete project?"
        description="Related tasks will keep their content but lose this project link."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingProject) return
          deleteProject(deletingProject.id)
          toast.success('Project deleted')
          setDeletingProject(null)
        }}
      />
    </div>
  )
}
