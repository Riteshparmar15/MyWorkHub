import { FolderKanban } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatShortDate, statusLabel } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type ProjectProgressProps = {
  projects: Project[]
  tasks: Task[]
}

export function ProjectProgress({ projects, tasks }: ProjectProgressProps) {
  const visible = projects
    .filter((project) => project.status !== 'archived' && project.status !== 'completed')
    .slice(0, 4)

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Project progress</h2>
          <p className="mt-0.5 text-meta">Active &amp; planned workstreams</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/projects">All projects</Link>
        </Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No active projects"
          description="Create a project to track milestones and linked tasks."
          className="py-8"
          action={
            <Button asChild size="sm">
              <Link to="/projects?create=1">New project</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {visible.map((project) => {
            const openTasks = tasks.filter(
              (task) =>
                task.projectId === project.id &&
                task.status !== 'completed' &&
                task.status !== 'archived',
            ).length

            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className="block rounded-md border border-border bg-surface-secondary/60 p-3 transition-ui hover:border-brand-blue/30 hover:bg-hover"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {project.name}
                      </p>
                      <p className="mt-0.5 text-meta">
                        {openTasks} open {openTasks === 1 ? 'task' : 'tasks'}
                        {project.deadline ? ` · Due ${formatShortDate(project.deadline)}` : ''}
                      </p>
                    </div>
                    <StatusBadge
                      label={statusLabel(project.status)}
                      tone={project.status === 'active' ? 'mint' : 'default'}
                    />
                  </div>
                  <div className="mt-2.5">
                    <ProgressBar value={project.progress} showLabel />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
