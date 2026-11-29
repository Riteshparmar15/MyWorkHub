import { motion } from 'framer-motion'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { toast } from 'sonner'
import { CalendarLegend } from '@/components/calendar/CalendarLegend'
import { EventChip } from '@/components/calendar/EventChip'
import { EventFormDialog } from '@/components/calendar/EventFormDialog'
import { UpcomingEvents } from '@/components/calendar/UpcomingEvents'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { TaskDetailPanel } from '@/components/tasks/TaskDetailPanel'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import {
  addDays,
  buildCalendarEvents,
  eventsForDate,
  formatDayTitle,
  formatMonthTitle,
  formatWeekRange,
  getMonthGrid,
  getWeekDays,
  isSameDate,
  localTodayKey,
  parseDateKey,
  toDateKey,
  upcomingEvents,
  type CalendarView,
} from '@/lib/calendar-utils'
import { cn } from '@/lib/utils'
import {
  TASK_CATEGORIES,
  createId,
  formatDisplayDate,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { CalendarEvent, Task } from '@/types'

const CALENDAR_EVENTS_KEY = 'myworkhub.calendar.events.v1'
const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function loadStandaloneEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(CALENDAR_EVENTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as CalendarEvent[]) : []
  } catch {
    return []
  }
}

export function CalendarPage() {
  const {
    tasks,
    projects,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    updateProject,
  } = useWorkspace()

  const [view, setView] = useState<CalendarView>('month')
  const [cursor, setCursor] = useState(() => parseDateKey(localTodayKey()))
  const [selectedDate, setSelectedDate] = useState(localTodayKey)
  const [projectFilter, setProjectFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [standaloneEvents, setStandaloneEvents] = useState<CalendarEvent[]>(loadStandaloneEvents)
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [eventFormOpen, setEventFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null)

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [taskDetailOpen, setTaskDetailOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)

  const openCreateEvent = useCallback(() => {
    setEditingEvent(null)
    setEventFormOpen(true)
  }, [])

  useCreateQueryFlag(openCreateEvent)

  useEffect(() => {
    try {
      localStorage.setItem(CALENDAR_EVENTS_KEY, JSON.stringify(standaloneEvents))
    } catch {
      // Ignore storage quota errors
    }
  }, [standaloneEvents])

  const allEvents = useMemo(
    () => buildCalendarEvents(tasks, projects, standaloneEvents),
    [tasks, projects, standaloneEvents],
  )

  const filteredEvents = useMemo(() => {
    return allEvents.filter((event) => {
      if (projectFilter !== 'all' && event.projectId !== projectFilter) return false
      if (categoryFilter !== 'all' && event.category !== categoryFilter) return false
      return true
    })
  }, [allEvents, projectFilter, categoryFilter])

  const upcoming = useMemo(
    () => upcomingEvents(filteredEvents, localTodayKey(), 8),
    [filteredEvents],
  )
  const selectedEvents = useMemo(
    () => eventsForDate(filteredEvents, selectedDate),
    [filteredEvents, selectedDate],
  )
  const monthCells = useMemo(() => getMonthGrid(cursor), [cursor])
  const weekDays = useMemo(() => getWeekDays(cursor), [cursor])

  const agendaGroups = useMemo(() => {
    const startKey = localTodayKey()
    const relevant = filteredEvents.filter((event) => event.date >= startKey)
    const map = new Map<string, typeof relevant>()
    for (const event of relevant) {
      const list = map.get(event.date) ?? []
      list.push(event)
      map.set(event.date, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [filteredEvents])

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const goToday = () => {
    const key = localTodayKey()
    setCursor(parseDateKey(key))
    setSelectedDate(key)
  }

  const shift = (amount: number) => {
    if (view === 'month') {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + amount, 1))
      return
    }
    if (view === 'week') {
      setCursor(addDays(cursor, amount * 7))
      return
    }
    const next = addDays(cursor, amount)
    setCursor(next)
    setSelectedDate(toDateKey(next))
  }

  const handleDropOnDate = (dragEvent: React.DragEvent, targetDateKey: string) => {
    dragEvent.preventDefault()
    const raw = dragEvent.dataTransfer.getData('application/x-mwh-cal')
    if (!raw) return
    try {
      const payload = JSON.parse(raw) as {
        id: string
        type: CalendarEvent['type']
        sourceId?: string
      }
      if (payload.type === 'task' && payload.sourceId) {
        updateTask(payload.sourceId, { dueDate: targetDateKey })
        toast.success(`Task moved to ${formatDisplayDate(targetDateKey)}`)
      } else if (payload.type === 'project' && payload.sourceId) {
        updateProject(payload.sourceId, { deadline: targetDateKey })
        toast.success(`Project deadline moved to ${formatDisplayDate(targetDateKey)}`)
      } else if (payload.type === 'event') {
        setStandaloneEvents((prev) =>
          prev.map((item) =>
            item.id === payload.id ? { ...item, date: targetDateKey } : item,
          ),
        )
        toast.success(`Event moved to ${formatDisplayDate(targetDateKey)}`)
      }
    } catch {
      // Ignore invalid drag payload
    }
  }

  const title =
    view === 'month'
      ? formatMonthTitle(cursor)
      : view === 'week'
        ? formatWeekRange(cursor)
        : view === 'day'
          ? formatDayTitle(cursor)
          : 'Agenda'

  const todayDate = new Date()

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Calendar"
        description="View task due dates, project deadlines, and scheduled events."
        badge={`${filteredEvents.length} items`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-border bg-card p-0.5">
              {(['month', 'week', 'day', 'agenda'] as CalendarView[]).map((mode) => (
                <Button
                  key={mode}
                  type="button"
                  size="sm"
                  variant={view === mode ? 'soft' : 'ghost'}
                  onClick={() => setView(mode)}
                  className="capitalize"
                >
                  {mode}
                </Button>
              ))}
            </div>
            <Button type="button" variant="outline" size="sm" onClick={goToday}>
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingEvent(null)
                setEventFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> Event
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
              <Plus className="h-4 w-4" /> Task
            </Button>
          </div>
        }
      />

      {/* Toolbar: navigation + filters + legend */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          {view !== 'agenda' ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => shift(-1)}
                aria-label="Previous"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="min-w-44 text-center text-section-title text-foreground sm:text-left">
                {title}
              </h2>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => shift(1)}
                aria-label="Next"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <h2 className="text-section-title text-foreground">Upcoming agenda</h2>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
            aria-label="Filter by project"
            className="h-9 w-auto min-w-[140px]"
          >
            <option value="all">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
          <Select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
            className="h-9 w-auto min-w-[130px]"
          >
            <option value="all">All categories</option>
            {TASK_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
          <CalendarLegend />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <motion.section
          key={view + title}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="min-w-0 rounded-lg border border-border bg-card p-3 shadow-card sm:p-4"
        >
          {view === 'month' ? (
            <>
              <div className="mb-2 grid grid-cols-7 gap-1">
                {weekdayLabels.map((label) => (
                  <div key={label} className="py-1 text-center text-label">
                    {label}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((day) => {
                  const key = toDateKey(day)
                  const dayEvents = eventsForDate(filteredEvents, key)
                  const inMonth = day.getMonth() === cursor.getMonth()
                  const isToday = isSameDate(day, todayDate)
                  const isSelected = key === selectedDate

                  return (
                    <div
                      key={key}
                      onDragOver={(dragEvent) => dragEvent.preventDefault()}
                      onDrop={(dragEvent) => handleDropOnDate(dragEvent, key)}
                      className={cn(
                        'min-h-[68px] min-w-0 rounded-md border p-1 transition-ui sm:min-h-24 sm:p-1.5',
                        inMonth
                          ? 'border-border bg-surface-secondary/40'
                          : 'border-transparent bg-muted/20 opacity-60',
                        isSelected && 'border-brand-blue/50 bg-soft/70',
                        isToday && 'ring-1 ring-brand-teal',
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDate(key)
                            setCursor(day)
                          }}
                          aria-label={`Select ${formatDayTitle(day)}`}
                          className={cn(
                            'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium transition-ui',
                            isToday
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground hover:bg-hover',
                          )}
                        >
                          {day.getDate()}
                        </button>
                        {dayEvents.length > 0 ? (
                          <Badge variant="outline" className="h-4 px-1 text-[10px]">
                            {dayEvents.length}
                          </Badge>
                        ) : null}
                      </div>

                      {/* Compact dots on very small screens, readable chips on sm+ */}
                      <div className="hidden space-y-1 sm:block">
                        {dayEvents.slice(0, 2).map((event) => (
                          <EventChip
                            key={event.id}
                            event={event}
                            dense
                            onEditEvent={(item) => {
                              setEditingEvent(item)
                              setEventFormOpen(true)
                            }}
                            onDeleteEvent={setDeletingEvent}
                            onOpenTask={(taskId) => {
                              setSelectedTaskId(taskId)
                              setTaskDetailOpen(true)
                            }}
                          />
                        ))}
                        {dayEvents.length > 2 ? (
                          <p className="px-0.5 text-[10px] text-text-muted">
                            +{dayEvents.length - 2} more
                          </p>
                        ) : null}
                      </div>
                      {dayEvents.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                          {dayEvents.slice(0, 3).map((event) => (
                            <span
                              key={event.id}
                              className={cn(
                                'h-1.5 w-1.5 rounded-full',
                                event.type === 'task'
                                  ? 'bg-brand-teal'
                                  : event.type === 'project'
                                    ? 'bg-warning'
                                    : 'bg-brand-blue',
                              )}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </>
          ) : null}

          {view === 'week' ? (
            <div className="grid gap-2 md:grid-cols-7">
              {weekDays.map((day) => {
                const key = toDateKey(day)
                const dayEvents = eventsForDate(filteredEvents, key)
                const isToday = isSameDate(day, todayDate)
                const isSelected = key === selectedDate
                return (
                  <div
                    key={key}
                    onDragOver={(dragEvent) => dragEvent.preventDefault()}
                    onDrop={(dragEvent) => handleDropOnDate(dragEvent, key)}
                    className={cn(
                      'min-h-36 min-w-0 rounded-md border p-2.5 transition-ui',
                      isSelected
                        ? 'border-brand-blue/50 bg-soft/70'
                        : 'border-border bg-surface-secondary/40',
                      isToday && 'ring-1 ring-brand-teal',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(key)
                        setCursor(day)
                      }}
                      className="flex w-full items-center justify-between text-left md:block"
                    >
                      <span className="text-label">
                        {weekdayLabels[day.getDay() === 0 ? 6 : day.getDay() - 1]}
                      </span>
                      <span
                        className={cn(
                          'mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold',
                          isToday ? 'bg-primary text-primary-foreground' : 'text-foreground',
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </button>
                    <div className="mt-2.5 space-y-1.5">
                      {dayEvents.length === 0 ? (
                        <p className="text-[11px] text-text-muted">No items</p>
                      ) : (
                        dayEvents.map((event) => (
                          <EventChip
                            key={event.id}
                            event={event}
                            dense
                            onEditEvent={(item) => {
                              setEditingEvent(item)
                              setEventFormOpen(true)
                            }}
                            onDeleteEvent={setDeletingEvent}
                            onOpenTask={(taskId) => {
                              setSelectedTaskId(taskId)
                              setTaskDetailOpen(true)
                            }}
                          />
                        ))
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}

          {view === 'day' ? (
            <div className="space-y-3 p-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-meta">Selected day</p>
                  <p className="text-section-title text-foreground">
                    {formatDayTitle(parseDateKey(selectedDate))}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingEvent(null)
                      setEventFormOpen(true)
                    }}
                  >
                    <Plus className="h-4 w-4" /> Event
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setEditingTask(null)
                      setTaskFormOpen(true)
                    }}
                  >
                    <Plus className="h-4 w-4" /> Task
                  </Button>
                </div>
              </div>
              {selectedEvents.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="Nothing scheduled"
                  description="No task due dates, project deadlines, or events on this day."
                  className="py-10"
                />
              ) : (
                <ul className="space-y-2">
                  {selectedEvents.map((event) => (
                    <li
                      key={event.id}
                      className="rounded-md border border-border bg-surface-secondary/60 p-2.5"
                    >
                      <EventChip
                        event={event}
                        onEditEvent={(item) => {
                          setEditingEvent(item)
                          setEventFormOpen(true)
                        }}
                        onDeleteEvent={setDeletingEvent}
                        onOpenTask={(taskId) => {
                          setSelectedTaskId(taskId)
                          setTaskDetailOpen(true)
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {view === 'agenda' ? (
            agendaGroups.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Empty agenda"
                description="No upcoming tasks, project deadlines, or events match your filters."
                className="py-10"
              />
            ) : (
              <div className="space-y-4">
                {agendaGroups.map(([dateKey, dayEvents]) => (
                  <div key={dateKey} className="space-y-2">
                    <div className="flex items-center justify-between border-b border-border pb-1.5">
                      <p className="text-card-title text-foreground">
                        {formatDayTitle(parseDateKey(dateKey))}
                      </p>
                      {dateKey === localTodayKey() ? <Badge variant="mint">Today</Badge> : null}
                    </div>
                    <ul className="space-y-1.5">
                      {dayEvents.map((event) => (
                        <li key={event.id}>
                          <EventChip
                            event={event}
                            onEditEvent={(item) => {
                              setEditingEvent(item)
                              setEventFormOpen(true)
                            }}
                            onDeleteEvent={setDeletingEvent}
                            onOpenTask={(taskId) => {
                              setSelectedTaskId(taskId)
                              setTaskDetailOpen(true)
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )
          ) : null}
        </motion.section>

        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-section-title text-foreground">Selected date</h2>
                <p className="text-meta">{formatDayTitle(parseDateKey(selectedDate))}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="soft"
                onClick={() => {
                  setEditingEvent(null)
                  setEventFormOpen(true)
                }}
              >
                <Plus className="h-4 w-4" /> Event
              </Button>
            </div>
            {selectedEvents.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-3 py-8 text-center text-meta">
                Nothing scheduled. Add an event or task for this date.
              </p>
            ) : (
              <ul className="space-y-2">
                {selectedEvents.map((event) => (
                  <li key={event.id}>
                    <EventChip
                      event={event}
                      onEditEvent={(item) => {
                        setEditingEvent(item)
                        setEventFormOpen(true)
                      }}
                      onDeleteEvent={setDeletingEvent}
                      onOpenTask={(taskId) => {
                        setSelectedTaskId(taskId)
                        setTaskDetailOpen(true)
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <UpcomingEvents
            events={upcoming}
            onEditEvent={(item) => {
              setEditingEvent(item)
              setEventFormOpen(true)
            }}
            onDeleteEvent={setDeletingEvent}
            onOpenTask={(taskId) => {
              setSelectedTaskId(taskId)
              setTaskDetailOpen(true)
            }}
          />
        </div>
      </div>

      <EventFormDialog
        open={eventFormOpen}
        onOpenChange={setEventFormOpen}
        initialEvent={editingEvent}
        defaultDate={selectedDate}
        onSubmit={(draft) => {
          if (editingEvent) {
            setStandaloneEvents((prev) =>
              prev.map((item) =>
                item.id === editingEvent.id ? { ...item, ...draft } : item,
              ),
            )
            toast.success('Event updated')
          } else {
            const next: CalendarEvent = {
              id: createId('cal'),
              title: draft.title,
              date: draft.date,
              type: 'event',
              priority: draft.priority,
              description: draft.description,
            }
            setStandaloneEvents((prev) => [next, ...prev])
            toast.success('Event created')
          }
        }}
      />

      <TaskFormDialog
        open={taskFormOpen}
        onOpenChange={setTaskFormOpen}
        projects={projects}
        initialTask={editingTask}
        defaults={{
          dueDate: selectedDate,
          startDate: selectedDate,
          myDay: selectedDate === localTodayKey(),
        }}
        onSubmit={(draft) => {
          if (editingTask) {
            updateTask(editingTask.id, draft)
            toast.success('Task saved')
          } else {
            addTask({
              ...draft,
              dueDate: draft.dueDate || selectedDate,
            })
            toast.success('Task created from calendar')
          }
        }}
      />

      <TaskDetailPanel
        task={selectedTask}
        projects={projects}
        open={taskDetailOpen}
        onOpenChange={setTaskDetailOpen}
        onEdit={(task) => {
          setEditingTask(task)
          setTaskDetailOpen(false)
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

      <ConfirmationDialog
        open={Boolean(deletingEvent)}
        onOpenChange={(open) => !open && setDeletingEvent(null)}
        title="Delete event?"
        description="This removes the event from your calendar."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingEvent) return
          setStandaloneEvents((prev) => prev.filter((item) => item.id !== deletingEvent.id))
          toast.success('Event deleted')
          setDeletingEvent(null)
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
          setTaskDetailOpen(false)
          setDeletingTask(null)
          toast.success('Task deleted')
        }}
      />
    </div>
  )
}
