import { motion, useReducedMotion } from 'framer-motion'
import { CalendarClock, CheckCircle2, Clock3, FolderKanban, ListTodo, NotebookPen, Plus, ShieldCheck, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { PageSkeleton } from '@/components/common/LoadingSkeleton'
import { GoalsHabitsSummary } from '@/components/dashboard/GoalsHabitsSummary'
import { LearningSnapshot } from '@/components/dashboard/LearningSnapshot'
import { MyTasksPanel } from '@/components/dashboard/MyTasksPanel'
import { ProjectProgress } from '@/components/dashboard/ProjectProgress'
import { QuickNotes } from '@/components/dashboard/QuickNotes'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { StatCard } from '@/components/dashboard/StatCard'
import { UpcomingDeadlines } from '@/components/dashboard/UpcomingDeadlines'
import { WelcomeSection } from '@/components/dashboard/WelcomeSection'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import {
  buildRecentActivity,
  buildUpcomingDeadlines,
  DASHBOARD_RANGE_LABELS,
  isTimestampInPastRange,
  type DashboardRange,
} from '@/lib/dashboard-utils'
import { todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Task } from '@/types'

export function DashboardPage() {
  const {
    ready,
    tasks,
    projects,
    notes,
    clients,
    courses,
    studySessions,
    goals,
    habits,
    journalEntries,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    toggleHabitDate,
  } = useWorkspace()

  const shouldReduceMotion = useReducedMotion()
  const [range, setRange] = useState<DashboardRange>('week')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
    try {
      return localStorage.getItem('myworkhub.onboarding.dismissed') === '1'
    } catch {
      return false
    }
  })

  const showOnboarding =
    !onboardingDismissed && tasks.length === 0 && projects.length === 0 && notes.length === 0

  const today = todayISO()
  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const nonArchivedTasks = useMemo(
    () => tasks.filter((task) => task.status !== 'archived'),
    [tasks],
  )

  const openTasks = useMemo(
    () => nonArchivedTasks.filter((task) => task.status !== 'completed'),
    [nonArchivedTasks],
  )

  const inProgressTasks = useMemo(
    () => nonArchivedTasks.filter((task) => task.status === 'in_progress'),
    [nonArchivedTasks],
  )

  const dueTodayCount = useMemo(
    () => openTasks.filter((task) => task.dueDate === today).length,
    [openTasks, today],
  )

  const overdueCount = useMemo(
    () => openTasks.filter((task) => task.dueDate && task.dueDate < today).length,
    [openTasks, today],
  )

  const completedInRange = useMemo(
    () =>
      nonArchivedTasks.filter(
        (task) => task.status === 'completed' && isTimestampInPastRange(task.updatedAt, range),
      ),
    [nonArchivedTasks, range],
  )

  const activeProjects = useMemo(
    () => projects.filter((project) => project.status === 'active'),
    [projects],
  )

  const upcomingDeadlines = useMemo(
    () => buildUpcomingDeadlines(tasks, projects, clients, range, 6),
    [tasks, projects, clients, range],
  )

  const recentActivity = useMemo(
    () =>
      buildRecentActivity(
        { tasks, projects, notes, clients, journalEntries },
        range,
        6,
      ),
    [tasks, projects, notes, clients, journalEntries, range],
  )

  const handleOpenTask = (task: Task) => {
    setSelectedTaskId(task.id)
    setDetailOpen(true)
  }

  const handleOpenTaskId = (taskId: string) => {
    setSelectedTaskId(taskId)
    setDetailOpen(true)
  }

  const handleToggleTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId)
    toggleTaskComplete(taskId)
    if (target && target.status !== 'completed') {
      toast.success('Task completed', { description: target.title })
    } else {
      toast.message('Task reopened')
    }
  }

  if (!ready) {
    return <PageSkeleton />
  }

  const fadeProps = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 6 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const },
      }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <WelcomeSection
        dueTodayCount={dueTodayCount}
        openTasksCount={openTasks.length}
        activeProjectsCount={activeProjects.length}
        range={range}
        onRangeChange={setRange}
        onQuickCreateTask={() => {
          setEditingTask(null)
          setFormOpen(true)
        }}
      />

      {showOnboarding ? (
        <section
          aria-label="Getting started"
          className="rounded-xl border border-primary/25 bg-card p-4 shadow-card sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <ShieldCheck className="h-4 w-4" />
                <span>Encrypted local workspace ready</span>
              </div>
              <h2 className="text-section-title text-foreground">Get started in 3 quick steps</h2>
              <p className="text-meta">
                All your data is encrypted locally in your browser. Start by adding a task, creating a project, or importing an existing backup.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss getting started"
              onClick={() => {
                setOnboardingDismissed(true)
                try {
                  localStorage.setItem('myworkhub.onboarding.dismissed', '1')
                } catch {
                  // Ignore storage errors
                }
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingTask(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Create first task
            </Button>
            <Button asChild type="button" size="sm" variant="outline">
              <Link to="/projects?create=1">
                <FolderKanban className="h-3.5 w-3.5" />
                Start a project
              </Link>
            </Button>
            <Button asChild type="button" size="sm" variant="outline">
              <Link to="/notes?create=1">
                <NotebookPen className="h-3.5 w-3.5" />
                Capture a note
              </Link>
            </Button>
            <Button asChild type="button" size="sm" variant="ghost">
              <Link to="/settings">Restore from backup</Link>
            </Button>
          </div>
        </section>
      ) : null}

      <motion.section {...fadeProps} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Tasks"
          value={nonArchivedTasks.length}
          helper={`${openTasks.length} open · ${activeProjects.length} active projects`}
          href="/tasks"
          icon={ListTodo}
          tone="default"
        />
        <StatCard
          label="Tasks In Progress"
          value={inProgressTasks.length}
          helper={`${dueTodayCount} due today`}
          href="/tasks"
          icon={Clock3}
          tone="info"
        />
        <StatCard
          label="Completed Tasks"
          value={completedInRange.length}
          helper={DASHBOARD_RANGE_LABELS[range]}
          href="/tasks"
          icon={CheckCircle2}
          tone="mint"
        />
        <StatCard
          label="Upcoming Deadlines"
          value={upcomingDeadlines.length}
          helper={overdueCount > 0 ? `${overdueCount} overdue` : DASHBOARD_RANGE_LABELS[range]}
          href="/calendar"
          icon={CalendarClock}
          tone={overdueCount > 0 ? 'warning' : 'default'}
        />
      </motion.section>

      <motion.section {...fadeProps} className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <MyTasksPanel
          tasks={tasks}
          projects={projects}
          onToggleComplete={handleToggleTask}
          onOpenTask={handleOpenTask}
          onCreateTask={() => {
            setEditingTask(null)
            setFormOpen(true)
          }}
        />
        <UpcomingDeadlines items={upcomingDeadlines} onOpenTaskId={handleOpenTaskId} />
      </motion.section>

      <motion.section {...fadeProps} className="grid gap-4 lg:grid-cols-2">
        <ProjectProgress projects={projects} tasks={tasks} />
        <RecentActivity items={recentActivity} />
      </motion.section>

      <motion.section {...fadeProps} className="grid gap-4 lg:grid-cols-3">
        <GoalsHabitsSummary
          goals={goals}
          habits={habits}
          onToggleHabit={(habitId) => {
            toggleHabitDate(habitId)
            toast.message('Habit updated')
          }}
        />
        <LearningSnapshot courses={courses} studySessions={studySessions} />
        <QuickNotes notes={notes} />
      </motion.section>

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onEdit={(task) => {
          setEditingTask(task)
          setDetailOpen(false)
          setFormOpen(true)
        }}
        onToggleComplete={handleToggleTask}
        onDelete={setDeletingTask}
      />

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        initialTask={editingTask}
        defaults={{ myDay: true, dueDate: today }}
        onSubmit={(draft) => {
          if (editingTask) {
            updateTask(editingTask.id, draft)
            toast.success('Task updated')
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
    </div>
  )
}
