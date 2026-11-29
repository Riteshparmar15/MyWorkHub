import { motion } from 'framer-motion'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Focus,
  Plus,
  SunMedium,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { FocusModeDialog } from '@/components/myday/FocusModeDialog'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { addDays, formatDayTitle, parseDateKey, toDateKey } from '@/lib/calendar-utils'
import { loadSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import {
  PRIORITIES,
  createId,
  formatShortDate,
  getProjectName,
  isSameDay,
  priorityRank,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority, Task, TimeBlock } from '@/types'

const DAILY_NOTES_KEY = 'myworkhub.myday.notes.v1'
const TIME_BLOCKS_KEY = 'myworkhub.myday.blocks.v1'

const blockStyles = {
  focus: 'border-brand-teal/35 bg-soft',
  meeting: 'border-brand-blue/35 bg-[color-mix(in_srgb,var(--brand-blue)_10%,transparent)]',
  break: 'border-brand-teal/30 bg-[color-mix(in_srgb,var(--brand-teal)_12%,transparent)]',
  admin: 'border-border bg-surface-secondary',
} as const

function loadTimeBlocks(): Record<string, TimeBlock[]> {
  try {
    const raw = localStorage.getItem(TIME_BLOCKS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, TimeBlock[]>) : {}
  } catch {
    return {}
  }
}

function loadDailyNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(DAILY_NOTES_KEY)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

export function MyDayPage() {
  const { tasks, projects, addTask, updateTask, deleteTask, toggleTaskComplete } = useWorkspace()
  const today = todayISO()

  const [selectedDate, setSelectedDate] = useState(today)
  const [quickTitle, setQuickTitle] = useState('')
  const [dailyNotesMap, setDailyNotesMap] = useState<Record<string, string>>(loadDailyNotes)
  const [timeBlocksMap, setTimeBlocksMap] = useState<Record<string, TimeBlock[]>>(loadTimeBlocks)
  const [blockTitle, setBlockTitle] = useState('')
  const [blockStart, setBlockStart] = useState('09:00')
  const [blockEnd, setBlockEnd] = useState('10:00')
  const [blockType, setBlockType] = useState<TimeBlock['type']>('focus')

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [focusTask, setFocusTask] = useState<Task | null>(null)

  const isToday = selectedDate === today
  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_NOTES_KEY, JSON.stringify(dailyNotesMap))
    } catch {
      // Ignore storage quota errors
    }
  }, [dailyNotesMap])

  useEffect(() => {
    try {
      localStorage.setItem(TIME_BLOCKS_KEY, JSON.stringify(timeBlocksMap))
    } catch {
      // Ignore storage quota errors
    }
  }, [timeBlocksMap])

  const dayTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (task.status === 'archived') return false
        const matchesDate =
          isSameDay(task.dueDate, selectedDate) || isSameDay(task.startDate, selectedDate)
        return isToday ? Boolean(task.myDay) || matchesDate : matchesDate
      })
      .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
  }, [tasks, selectedDate, isToday])

  const openDayTasks = useMemo(
    () => dayTasks.filter((task) => task.status !== 'completed'),
    [dayTasks],
  )
  const completedDayTasks = useMemo(
    () => dayTasks.filter((task) => task.status === 'completed'),
    [dayTasks],
  )
  const topThreePriorities = useMemo(() => openDayTasks.slice(0, 3), [openDayTasks])

  const carryForwardTasks = useMemo(() => {
    return tasks
      .filter(
        (task) =>
          task.status !== 'completed' &&
          task.status !== 'archived' &&
          Boolean(task.dueDate) &&
          (task.dueDate as string) < selectedDate,
      )
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  }, [tasks, selectedDate])

  const progress = dayTasks.length
    ? Math.round((completedDayTasks.length / dayTasks.length) * 100)
    : 0

  const shiftDay = (delta: number) => {
    const next = addDays(parseDateKey(selectedDate), delta)
    setSelectedDate(toDateKey(next))
  }

  const handleQuickCreate = () => {
    const title = quickTitle.trim()
    if (!title) return
    const defaults = loadSettings()
    addTask({
      title,
      description: '',
      priority: defaults.defaultTaskPriority ?? 'medium',
      status: 'todo',
      category: 'Personal',
      projectId: null,
      dueDate: selectedDate,
      startDate: selectedDate,
      myDay: isToday,
    })
    setQuickTitle('')
    toast.success(`Added to ${isToday ? 'My Day' : formatShortDate(selectedDate)}`)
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

  const handleMoveToDate = (taskId: string, nextDate: string) => {
    updateTask(taskId, {
      dueDate: nextDate || null,
      myDay: nextDate === today,
    })
    toast.success(nextDate ? `Scheduled for ${formatShortDate(nextDate)}` : 'Schedule cleared')
  }

  const dailyNote = dailyNotesMap[selectedDate] ?? ''
  const dayBlocks = timeBlocksMap[selectedDate] ?? []

  const handleAddBlock = (event: React.FormEvent) => {
    event.preventDefault()
    if (!blockTitle.trim()) return
    const next: TimeBlock = {
      id: createId('blk'),
      title: blockTitle.trim(),
      start: blockStart,
      end: blockEnd,
      type: blockType,
    }
    setTimeBlocksMap((prev) => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] ?? []), next].sort((a, b) =>
        a.start.localeCompare(b.start),
      ),
    }))
    setBlockTitle('')
    toast.success('Time block added')
  }

  const handleRemoveBlock = (blockId: string) => {
    setTimeBlocksMap((prev) => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] ?? []).filter((b) => b.id !== blockId),
    }))
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="My Day"
        description={formatDayTitle(parseDateKey(selectedDate))}
        badge={isToday ? 'Today' : formatShortDate(selectedDate)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border border-border bg-card p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => shiftDay(-1)}
                aria-label="Previous day"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Input
                type="date"
                value={selectedDate}
                onChange={(event) => {
                  if (event.target.value) setSelectedDate(event.target.value)
                }}
                aria-label="Select date"
                className="h-9 w-[142px] border-0 bg-transparent px-2 text-[13px] shadow-none focus-visible:ring-0"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => shiftDay(1)}
                aria-label="Next day"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            {!isToday ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setSelectedDate(today)}>
                Today
              </Button>
            ) : null}
            <Button
              type="button"
              variant="mint"
              size="sm"
              onClick={() => {
                setEditingTask(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> New task
            </Button>
          </div>
        }
      />

      {/* Quick add + Daily progress */}
      <section className="grid gap-4 lg:grid-cols-[1.45fr_0.9fr]">
        <div className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
          <label htmlFor="myday-quick-task" className="text-section-title text-foreground">
            Quick plan for {isToday ? 'today' : formatShortDate(selectedDate)}
          </label>
          <p className="mt-0.5 text-meta">Press Enter to add directly without opening a form.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input
              id="myday-quick-task"
              value={quickTitle}
              onChange={(event) => setQuickTitle(event.target.value)}
              placeholder={`Add a task for ${isToday ? 'today' : formatShortDate(selectedDate)}...`}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  handleQuickCreate()
                }
              }}
            />
            <Button type="button" onClick={handleQuickCreate} className="shrink-0">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
          <ProgressRing value={progress} size={68} strokeWidth={5} label="done" />
          <div className="min-w-0 flex-1">
            <p className="text-section-title text-foreground">Daily progress</p>
            <p className="mt-0.5 text-meta">
              {completedDayTasks.length} of {dayTasks.length} completed · {openDayTasks.length} remaining
            </p>
            <div className="mt-3">
              <ProgressBar value={progress} />
            </div>
          </div>
        </div>
      </section>

      {/* Top 3 priorities */}
      <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-section-title text-foreground">Top three priorities</h2>
            <p className="mt-0.5 text-meta">Highest-priority open tasks for this day</p>
          </div>
          <Badge variant="outline">{topThreePriorities.length} / 3</Badge>
        </div>

        {topThreePriorities.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-4 py-6 text-center text-meta">
            No open priority tasks for {isToday ? 'today' : formatShortDate(selectedDate)}.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {topThreePriorities.map((task, index) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-3 rounded-md border border-border bg-surface-secondary/60 p-3.5 transition-ui hover:border-brand-blue/30"
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleComplete(task.id)}
                    className="mt-0.5 shrink-0 text-muted-foreground transition-ui hover:text-brand-teal"
                    aria-label={`Mark "${task.title}" complete`}
                  >
                    <Circle className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-text-muted">
                        Priority #{index + 1}
                      </span>
                      <PriorityBadge priority={task.priority} />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id)
                        setDetailOpen(true)
                      }}
                      className="mt-1 block w-full text-left text-[13px] font-medium text-foreground hover:text-brand-blue"
                    >
                      {task.title}
                    </button>
                    <p className="mt-1 text-[11px] text-text-secondary">
                      {getProjectName(projects, task.projectId)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => setFocusTask(task)}
                  >
                    <Focus className="h-3.5 w-3.5" /> Focus
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Main 2-column workspace */}
      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          {/* Daily task list */}
          <div className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-section-title text-foreground">Daily task list</h2>
                <p className="mt-0.5 text-meta">
                  Update priority, reschedule, or start focus mode inline
                </p>
              </div>
              <Badge variant="outline">{openDayTasks.length} open</Badge>
            </div>

            {openDayTasks.length === 0 ? (
              <EmptyState
                icon={SunMedium}
                title="No open tasks for this day"
                description="Use the quick plan bar above or carry forward an overdue task."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-border">
                {openDayTasks.map((task) => (
                  <li key={task.id} className="space-y-2.5 py-3 first:pt-1 last:pb-1">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(task.id)}
                        className="mt-0.5 shrink-0 text-muted-foreground transition-ui hover:text-brand-teal"
                        aria-label={`Mark "${task.title}" complete`}
                      >
                        <Circle className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTaskId(task.id)
                          setDetailOpen(true)
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-[13px] font-medium text-foreground hover:text-brand-blue">
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-meta">
                          {getProjectName(projects, task.projectId)} · {task.category}
                        </p>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setFocusTask(task)}
                        aria-label={`Focus on "${task.title}"`}
                        title="Start focus mode"
                      >
                        <Focus className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-7">
                      <Select
                        value={task.priority}
                        onChange={(event) => {
                          updateTask(task.id, { priority: event.target.value as Priority })
                          toast.message('Priority updated')
                        }}
                        aria-label={`Priority for ${task.title}`}
                        className="h-9 w-auto min-w-[104px] text-xs"
                      >
                        {PRIORITIES.map((priority) => (
                          <option key={priority} value={priority}>
                            {priority.charAt(0).toUpperCase() + priority.slice(1)}
                          </option>
                        ))}
                      </Select>

                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          type="date"
                          value={task.dueDate ?? ''}
                          onChange={(event) => handleMoveToDate(task.id, event.target.value)}
                          aria-label={`Schedule date for ${task.title}`}
                          className="h-9 w-[138px] text-xs"
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Carry-forward tasks */}
          <div className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-section-title text-foreground">Carry-forward tasks</h2>
                <p className="mt-0.5 text-meta">
                  Unfinished tasks scheduled before {formatShortDate(selectedDate)}
                </p>
              </div>
              <Badge variant={carryForwardTasks.length > 0 ? 'warning' : 'outline'}>
                {carryForwardTasks.length}
              </Badge>
            </div>

            {carryForwardTasks.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-4 py-6 text-center text-meta">
                Nothing to carry forward. You&apos;re caught up.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {carryForwardTasks.slice(0, 6).map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id)
                        setDetailOpen(true)
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {task.title}
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      <p className="mt-0.5 text-meta">
                        Was due {formatShortDate(task.dueDate)} · {getProjectName(projects, task.projectId)}
                      </p>
                    </button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleMoveToDate(task.id, selectedDate)}
                    >
                      Move to {isToday ? 'today' : formatShortDate(selectedDate)}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Completed tasks */}
          <div className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-section-title text-foreground">Completed tasks</h2>
              <Badge variant="mint">{completedDayTasks.length}</Badge>
            </div>

            {completedDayTasks.length === 0 ? (
              <p className="text-meta">Complete a task above to see it checked off here.</p>
            ) : (
              <ul className="divide-y divide-border">
                {completedDayTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task.id)}
                      className="shrink-0 text-brand-teal transition-ui hover:opacity-80"
                      aria-label={`Reopen "${task.title}"`}
                    >
                      <motion.span
                        initial={{ scale: 0.8 }}
                        animate={{ scale: 1 }}
                        className="inline-flex"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </motion.span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id)
                        setDetailOpen(true)
                      }}
                      className="min-w-0 flex-1 text-left text-[13px] text-muted-foreground line-through hover:text-foreground"
                    >
                      {task.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right column: Time-block timeline + Daily notes */}
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-blue" />
                <div>
                  <h2 className="text-section-title text-foreground">Time-block timeline</h2>
                  <p className="text-meta">Plan focused blocks for {isToday ? 'today' : formatShortDate(selectedDate)}</p>
                </div>
              </div>
              <Badge variant="outline">{dayBlocks.length}</Badge>
            </div>

            <form onSubmit={handleAddBlock} className="mb-3 space-y-2">
              <Input
                value={blockTitle}
                onChange={(event) => setBlockTitle(event.target.value)}
                placeholder="Block title (e.g. Deep work)..."
                aria-label="Time block title"
                className="h-9 text-xs"
              />
              <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-1.5">
                <Input
                  type="time"
                  value={blockStart}
                  onChange={(event) => setBlockStart(event.target.value)}
                  aria-label="Start time"
                  className="h-9 px-2 text-xs"
                />
                <Input
                  type="time"
                  value={blockEnd}
                  onChange={(event) => setBlockEnd(event.target.value)}
                  aria-label="End time"
                  className="h-9 px-2 text-xs"
                />
                <Select
                  value={blockType}
                  onChange={(event) => setBlockType(event.target.value as TimeBlock['type'])}
                  aria-label="Block type"
                  className="h-9 px-2 text-xs"
                >
                  <option value="focus">Focus</option>
                  <option value="meeting">Meeting</option>
                  <option value="admin">Admin</option>
                  <option value="break">Break</option>
                </Select>
                <Button type="submit" size="sm" variant="outline" aria-label="Add time block">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </form>

            {dayBlocks.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-3 py-5 text-center text-meta">
                No time blocks scheduled yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {dayBlocks.map((block) => (
                  <li
                    key={block.id}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-md border px-3 py-2',
                      blockStyles[block.type],
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{block.title}</p>
                      <span className="text-meta">
                        {block.start}–{block.end} · {block.type}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemoveBlock(block.id)}
                      aria-label={`Remove ${block.title}`}
                      className="h-7 w-7 shrink-0 text-muted-foreground"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <label htmlFor="myday-daily-notes" className="text-section-title text-foreground">
                  Daily notes
                </label>
                <p className="text-meta">
                  Saved locally for {isToday ? 'today' : formatShortDate(selectedDate)}
                </p>
              </div>
            </div>
            <Textarea
              id="myday-daily-notes"
              value={dailyNote}
              onChange={(event) =>
                setDailyNotesMap((prev) => ({
                  ...prev,
                  [selectedDate]: event.target.value,
                }))
              }
              placeholder="Capture daily intention, blockers, or end-of-day reflection..."
              className="min-h-[160px]"
            />
          </section>
        </div>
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
        onToggleComplete={handleToggleComplete}
        onDelete={setDeletingTask}
      />

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        initialTask={editingTask}
        defaults={{ myDay: isToday, dueDate: selectedDate, startDate: selectedDate }}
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

      <FocusModeDialog
        task={focusTask}
        projects={projects}
        open={Boolean(focusTask)}
        onOpenChange={(open) => !open && setFocusTask(null)}
        onComplete={handleToggleComplete}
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
