import { motion } from 'framer-motion'
import { Archive, ArchiveRestore, Briefcase, Calendar, MoreHorizontal, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatShortDate, statusLabel } from '@/lib/workspace-utils'
import type { Project } from '@/types'

type ProjectCardProps = {
  project: Project
  progress: number
  taskCount: number
  clientName?: string | null
  onEdit: (project: Project) => void
  onArchive: (project: Project) => void
  onDelete: (project: Project) => void
}

export function ProjectCard({
  project,
  progress,
  taskCount,
  clientName,
  onEdit,
  onArchive,
  onDelete,
}: ProjectCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col justify-between rounded-lg border border-border bg-card p-5 shadow-card transition-ui hover:border-brand-blue/30"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/projects/${project.id}`}
              className="text-[15px] font-semibold text-foreground hover:text-brand-blue"
            >
              {project.name}
            </Link>
            <p className="mt-1.5 line-clamp-2 text-meta leading-relaxed">
              {project.description || 'No objective added yet.'}
            </p>
          </div>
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
              <DropdownMenuItem onClick={() => onEdit(project)}>Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onArchive(project)}>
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
                onClick={() => onDelete(project)}
              >
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <PriorityBadge priority={project.priority} />
          <StatusBadge
            label={statusLabel(project.status)}
            tone={
              project.status === 'completed'
                ? 'success'
                : project.status === 'active'
                  ? 'mint'
                  : 'default'
            }
          />
          <StatusBadge label={project.category} tone="info" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <ProgressBar value={progress} showLabel />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-meta">
          <div className="flex flex-wrap items-center gap-2.5">
            <span>
              {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
            </span>
            {clientName ? (
              <span className="inline-flex items-center gap-1 text-foreground">
                <Briefcase className="h-3 w-3 text-brand-blue" />
                {clientName}
              </span>
            ) : null}
          </div>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatShortDate(project.deadline)}
          </span>
        </div>
      </div>
    </motion.article>
  )
}
