import { FolderKanban, LayoutGrid, List, Plus } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { formatShortDate, PROJECT_STATUSES, statusLabel, TASK_CATEGORIES } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Project, ProjectStatus } from '@/types'

type ViewMode = 'grid' | 'list'

export function ProjectsPage() {
  const { projects, tasks, addProject, updateProject, deleteProject } = useWorkspace()
  const [view, setView] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all')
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
      if (statusFilter !== 'all' && project.status !== statusFilter) return false
      if (categoryFilter !== 'all' && project.category !== categoryFilter) return false
      if (!query) return true
      return (
        project.name.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query)
      )
    })
  }, [projects, search, statusFilter, categoryFilter])

  const taskCountFor = (projectId: string) =>
    tasks.filter((task) => task.projectId === projectId && task.status !== 'archived').length

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Projects"
        description="Track initiatives, deadlines, and progress across every workstream."
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <>
            <div className="flex rounded-xl border border-border bg-card p-1">
              <Button
                variant={view === 'grid' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('grid')}
              >
                <LayoutGrid /> Grid
              </Button>
              <Button
                variant={view === 'list' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List /> List
              </Button>
            </div>
            <Button onClick={openCreate}>
              <Plus /> New project
            </Button>
          </>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search projects...">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as ProjectStatus | 'all')}
          className="w-auto min-w-36"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {PROJECT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replace('_', ' ')}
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
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a project to group related tasks and deadlines."
          action={
            <Button
              onClick={() => {
                setEditingProject(null)
                setFormOpen(true)
              }}
            >
              <Plus /> Create project
            </Button>
          }
        />
      ) : view === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              taskCount={taskCountFor(project.id)}
              onEdit={(item) => {
                setEditingProject(item)
                setFormOpen(true)
              }}
              onDelete={setDeletingProject}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="hidden grid-cols-[1.4fr_0.7fr_0.7fr_0.8fr_0.7fr] gap-3 border-b border-border bg-muted/40 px-4 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground md:grid">
            <span>Project</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Progress</span>
            <span>Deadline</span>
          </div>
          <ul className="divide-y divide-border">
            {filtered.map((project) => (
              <li
                key={project.id}
                className="grid gap-3 px-4 py-4 md:grid-cols-[1.4fr_0.7fr_0.7fr_0.8fr_0.7fr] md:items-center"
              >
                <div>
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-medium text-foreground hover:text-primary"
                  >
                    {project.name}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {project.category} · {taskCountFor(project.id)} tasks
                  </p>
                </div>
                <StatusBadge label={statusLabel(project.status)} tone="mint" />
                <PriorityBadge priority={project.priority} />
                <ProgressBar value={project.progress} />
                <span className="text-sm text-muted-foreground">
                  {formatShortDate(project.deadline)}
                </span>
              </li>
            ))}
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
