import { CalendarClock, CheckCircle2, FolderKanban, SunMedium } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { GoalsHabitsSummary } from '@/components/dashboard/GoalsHabitsSummary'
import { LearningSnapshot } from '@/components/dashboard/LearningSnapshot'
import { PriorityTasks } from '@/components/dashboard/PriorityTasks'
import { ProjectProgress } from '@/components/dashboard/ProjectProgress'
import { QuickNotes } from '@/components/dashboard/QuickNotes'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { StatCard } from '@/components/dashboard/StatCard'
import { TodayFocus } from '@/components/dashboard/TodayFocus'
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
import { isSameDay, priorityRank, todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Task } from '@/types'

export function DashboardPage() {
  const {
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

  const [range, setRange] = useState<DashboardRange>('week')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const today = todayISO()
  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const openTasks = useMemo(
    () => tasks.filter((task) => task.status !== 'completed' && task.status !== 'archived'),
    [tasks],
  )

  const todayTasks = useMemo(
    () =>
      tasks
        .filter(
          (task) =>
            task.status !== 'archived' &&
            (task.myDay || isSameDay(task.dueDate, today) || isSameDay(task.startDate, today)),
        )
        .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority)),
    [tasks, today],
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
      tasks.filter(
        (task) => task.status === 'completed' && isTimestampInPastRange(task.updatedAt, range),
      ),
    [tasks, range],
  )

  const activeProjects = useMemo(
    () => projects.filter((project) => project.status === 'active'),
    [projects],
  )

  const priorityTasks = useMemo(
    () =>
      openTasks
        .filter((task) => task.priority === 'urgent' || task.priority === 'high')
        .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority)),
    [openTasks],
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

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Tasks due today"
          value={dueTodayCount}
          helper={overdueCount > 0 ? `${overdueCount} overdue` : 'No overdue tasks'}
          href="/my-day"
          icon={SunMedium}
          tone={overdueCount > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Tasks completed"
          value={completedInRange.length}
          helper={DASHBOARD_RANGE_LABELS[range]}
          href="/tasks"
          icon={CheckCircle2}
          tone="mint"
        />
        <StatCard
          label="Active projects"
          value={activeProjects.length}
          helper={`${projects.length} total in workspace`}
          href="/projects"
          icon={FolderKanban}
          tone="info"
        />
        <StatCard
          label="Upcoming deadlines"
          value={upcomingDeadlines.length}
          helper={DASHBOARD_RANGE_LABELS[range]}
          href="/calendar"
          icon={CalendarClock}
          tone="default"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <TodayFocus
          tasks={todayTasks}
          projects={projects}
          onToggleComplete={handleToggleTask}
          onOpenTask={handleOpenTask}
          onCreateTask={() => {
            setEditingTask(null)
            setFormOpen(true)
          }}
        />
        <UpcomingDeadlines items={upcomingDeadlines} onOpenTaskId={handleOpenTaskId} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <PriorityTasks
          tasks={priorityTasks}
          projects={projects}
          onToggleComplete={handleToggleTask}
          onOpenTask={handleOpenTask}
        />
        <ProjectProgress projects={projects} tasks={tasks} />
        <RecentActivity items={recentActivity} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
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
      </section>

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
