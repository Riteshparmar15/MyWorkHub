import { FolderKanban, NotebookPen, Plus, ShieldCheck, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { PageSkeleton } from '@/components/common/LoadingSkeleton'
import { ActiveProjectTile } from '@/components/dashboard/ActiveProjectTile'
import { FocusTimerTile } from '@/components/dashboard/FocusTimerTile'
import { InboxCaptureTile } from '@/components/dashboard/InboxCaptureTile'
import { PriorityTasksTile } from '@/components/dashboard/PriorityTasksTile'
import { QuickNotesTile } from '@/components/dashboard/QuickNotesTile'
import { RecentActivityTile } from '@/components/dashboard/RecentActivityTile'
import { ScheduleTimelineTile } from '@/components/dashboard/ScheduleTimelineTile'
import { WeeklyGoalsTile } from '@/components/dashboard/WeeklyGoalsTile'
import { WelcomeSection } from '@/components/dashboard/WelcomeSection'
import { FocusModeDialog } from '@/components/myday/FocusModeDialog'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Button } from '@/components/ui/button'
import {
  buildRecentActivity,
  DASHBOARD_RANGE_LABELS,
  isTimestampInPastRange,
  type DashboardRange,
} from '@/lib/dashboard-utils'
import { loadSettings } from '@/lib/settings'
import { todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Task } from '@/types'

export function DashboardPage() {
  const {
    ready,
    tasks,
    projects,
    inbox,
    notes,
    clients,
    goals,
    habits,
    journalEntries,
    calendarEvents,
    timeBlocks,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    addTimeBlock,
    removeTimeBlock,
    addNote,
    toggleNotePin,
    updateGoal,
    toggleHabitDate,
    captureInbox,
    convertInboxToTask,
    convertInboxToNote,
    archiveInboxItem,
  } = useWorkspace()

  const [range, setRange] = useState<DashboardRange>('week')
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [focusTask, setFocusTask] = useState<Task | null>(null)
  const [focusOpen, setFocusOpen] = useState(false)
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

  const dueTodayCount = useMemo(
    () => openTasks.filter((task) => task.dueDate === today || task.myDay).length,
    [openTasks, today],
  )

  const completedInRangeCount = useMemo(
    () =>
      nonArchivedTasks.filter(
        (task) => task.status === 'completed' && isTimestampInPastRange(task.updatedAt, range),
      ).length,
    [nonArchivedTasks, range],
  )

  const activeProjectsCount = useMemo(
    () => projects.filter((project) => project.status === 'active').length,
    [projects],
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

  const handleToggleTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId)
    toggleTaskComplete(taskId)
    if (target && target.status !== 'completed') {
      toast.success('Task completed', { description: target.title })
    } else {
      toast.message('Task reopened')
    }
  }

  const handleQuickAddTask = (title: string) => {
    const defaults = loadSettings()
    addTask({
      title,
      description: '',
      priority: defaults.defaultTaskPriority ?? 'medium',
      status: 'todo',
      category: 'Personal',
      projectId: null,
      dueDate: today,
      startDate: today,
      myDay: true,
    })
    toast.success('Added to Today')
  }

  if (!ready) {
    return <PageSkeleton />
  }

  const todayBlocks = timeBlocks[today] ?? []

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <WelcomeSection
        dueTodayCount={dueTodayCount}
        openTasksCount={openTasks.length}
        activeProjectsCount={activeProjectsCount}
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
          className="rounded-[18px] border border-primary/25 bg-card p-5 shadow-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <ShieldCheck className="h-4 w-4" />
                <span>Encrypted local workspace ready</span>
              </div>
              <h2 className="text-section-title text-foreground">Get started in 3 quick steps</h2>
              <p className="text-meta">
                All your data is encrypted locally in your browser. Start by adding a priority task, starting a project, or restoring an encrypted backup.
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

      {/* Modular Bento Grid — 12-col Desktop (xl+) / 2-col Tablet & Laptop / 1-col Mobile */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* 1. Priority Tasks — Large 2x2 Hero Tile */}
        <PriorityTasksTile
          tasks={tasks}
          projects={projects}
          index={0}
          className="md:col-span-2 xl:col-span-6 xl:row-span-2"
          onQuickAdd={handleQuickAddTask}
          onToggleComplete={handleToggleTask}
          onOpenTask={handleOpenTask}
          onEditTask={(task) => {
            setEditingTask(task)
            setFormOpen(true)
          }}
          onDeleteTask={setDeletingTask}
          onOpenFullDialog={() => {
            setEditingTask(null)
            setFormOpen(true)
          }}
        />

        {/* 2. Schedule / Time Blocks — Tall 1x2 Tile */}
        <ScheduleTimelineTile
          dateKey={today}
          blocks={todayBlocks}
          events={calendarEvents}
          index={1}
          className="md:col-span-1 xl:col-span-3 xl:row-span-2"
          onAddBlock={(block) => {
            addTimeBlock(today, block)
            toast.success('Time block added')
          }}
          onRemoveBlock={(blockId) => {
            removeTimeBlock(today, blockId)
            toast.message('Time block removed')
          }}
        />

        {/* 3. Focus / Deep Work Timer — 1x1 Tile */}
        <FocusTimerTile
          tasks={tasks}
          index={2}
          className="md:col-span-1 xl:col-span-3"
          onOpenDistractionFree={(task) => {
            setFocusTask(task)
            setFocusOpen(true)
          }}
        />

        {/* 4. Active Project Progress — 1x1 Tile */}
        <ActiveProjectTile
          projects={projects}
          tasks={tasks}
          index={3}
          className="md:col-span-1 xl:col-span-3"
        />

        {/* 5. Quick Notes / Capture — 1x1 Tile */}
        <QuickNotesTile
          notes={notes}
          index={4}
          className="md:col-span-1 xl:col-span-4"
          onCreateNote={(draft) => {
            addNote(draft)
            toast.success('Note saved locally')
          }}
          onTogglePin={(id) => {
            toggleNotePin(id)
            toast.message('Note pin updated')
          }}
        />

        {/* 6. Weekly Goals — 1x1 Tile */}
        <WeeklyGoalsTile
          goals={goals}
          habits={habits}
          index={5}
          className="md:col-span-1 xl:col-span-4"
          onToggleHabit={(habitId) => {
            toggleHabitDate(habitId)
            toast.message('Habit updated')
          }}
          onBumpGoalProgress={(goalId, nextProgress) => {
            updateGoal(goalId, {
              progress: nextProgress,
              status: nextProgress >= 100 ? 'completed' : 'active',
            })
            toast.success(nextProgress >= 100 ? 'Goal completed!' : 'Goal progress updated')
          }}
        />

        {/* 7. Inbox / Captures — 1x1 / Wide Tile */}
        <InboxCaptureTile
          items={inbox}
          index={6}
          className="md:col-span-1 xl:col-span-4"
          onCapture={(content) => {
            captureInbox(content, 'idea')
            toast.success('Captured to Inbox')
          }}
          onConvertToTask={(id) => {
            const created = convertInboxToTask(id, { dueDate: today })
            if (created) toast.success('Converted to task', { description: created.title })
          }}
          onConvertToNote={(id) => {
            const created = convertInboxToNote(id)
            if (created) toast.success('Saved as note', { description: created.title })
          }}
          onArchive={(id) => {
            archiveInboxItem(id)
            toast.message('Inbox item archived')
          }}
        />

        {/* 8. Recent Activity / What I Shipped — Wide Supporting Strip */}
        <RecentActivityTile
          items={recentActivity}
          shippedCount={completedInRangeCount}
          rangeLabel={DASHBOARD_RANGE_LABELS[range]}
          index={7}
          className="md:col-span-2 xl:col-span-12"
        />
      </div>

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        clients={clients}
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
        clients={clients}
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

      <FocusModeDialog
        task={focusTask}
        projects={projects}
        open={focusOpen}
        onOpenChange={setFocusOpen}
        onComplete={handleToggleTask}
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
