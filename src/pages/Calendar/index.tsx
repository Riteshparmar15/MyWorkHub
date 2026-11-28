import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { CalendarLegend } from '@/components/calendar/CalendarLegend'
import { EventChip } from '@/components/calendar/EventChip'
import { UpcomingEvents } from '@/components/calendar/UpcomingEvents'
import { PageHeader } from '@/components/common/PageHeader'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { demoCalendarEvents, WORKSPACE_DEMO_LABEL } from '@/data/workspace'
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
  parseDateKey,
  toDateKey,
  upcomingEvents,
  type CalendarView,
} from '@/lib/calendar-utils'
import { todayISO } from '@/lib/workspace-utils'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarPage() {
  const { tasks, projects, addTask } = useWorkspace()
  const [view, setView] = useState<CalendarView>('month')
  const [cursor, setCursor] = useState(() => parseDateKey(todayISO()))
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const [formOpen, setFormOpen] = useState(false)

  const events = useMemo(
    () => buildCalendarEvents(tasks, projects, demoCalendarEvents),
    [tasks, projects],
  )

  const upcoming = useMemo(() => upcomingEvents(events), [events])
  const selectedEvents = eventsForDate(events, selectedDate)
  const monthCells = useMemo(() => getMonthGrid(cursor), [cursor])
  const weekDays = useMemo(() => getWeekDays(cursor), [cursor])

  const goToday = () => {
    const today = parseDateKey(todayISO())
    setCursor(today)
    setSelectedDate(todayISO())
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

  const title =
    view === 'month'
      ? formatMonthTitle(cursor)
      : view === 'week'
        ? formatWeekRange(cursor)
        : formatDayTitle(cursor)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Calendar"
        description="See task deadlines, project milestones, and events in one place."
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <>
            <div className="flex rounded-xl border border-border bg-card p-1">
              {(['month', 'week', 'day'] as CalendarView[]).map((mode) => (
                <Button
                  key={mode}
                  size="sm"
                  variant={view === mode ? 'soft' : 'ghost'}
                  onClick={() => setView(mode)}
                  className="capitalize"
                >
                  {mode}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={goToday}>
              Today
            </Button>
            <Button
              onClick={() => setFormOpen(true)}
            >
              <Plus /> Task on date
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => shift(-1)} aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-48 text-center text-lg font-semibold text-foreground sm:text-left">
            {title}
          </h2>
          <Button variant="outline" size="icon-sm" onClick={() => shift(1)} aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <CalendarLegend />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <motion.section
          key={view + title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl border border-border bg-card p-3 shadow-card sm:p-4"
        >
          {view === 'month' ? (
            <>
              <div className="mb-2 grid grid-cols-7 gap-1 px-1">
                {weekdayLabels.map((label) => (
                  <div
                    key={label}
                    className="py-1 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    {label}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((day) => {
                  const key = toDateKey(day)
                  const dayEvents = eventsForDate(events, key)
                  const inMonth = day.getMonth() === cursor.getMonth()
                  const isToday = isSameDate(day, new Date())
                  const isSelected = key === selectedDate

                  return (
                    <div
                      key={key}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedDate(key)
                        setCursor(day)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedDate(key)
                          setCursor(day)
                        }
                      }}
                      className={cn(
                        'min-h-24 cursor-pointer rounded-xl border p-1.5 text-left transition-colors sm:min-h-28',
                        inMonth ? 'border-border bg-background/50' : 'border-transparent bg-muted/20',
                        isSelected && 'border-primary/40 bg-soft/50',
                        isToday && 'ring-1 ring-primary/40',
                      )}
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span
                          className={cn(
                            'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs',
                            isToday
                              ? 'bg-primary text-primary-foreground'
                              : inMonth
                                ? 'text-foreground'
                                : 'text-muted-foreground',
                          )}
                        >
                          {day.getDate()}
                        </span>
                        {dayEvents.length > 0 ? (
                          <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                            {dayEvents.length}
                          </Badge>
                        ) : null}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 2).map((event) => (
                          <EventChip key={event.id} event={event} dense />
                        ))}
                        {dayEvents.length > 2 ? (
                          <p className="px-0.5 text-[10px] text-muted-foreground">
                            +{dayEvents.length - 2} more
                          </p>
                        ) : null}
                      </div>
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
                const dayEvents = eventsForDate(events, key)
                const isToday = isSameDate(day, new Date())
                const isSelected = key === selectedDate
                return (
                  <div
                    key={key}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedDate(key)
                      setCursor(day)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedDate(key)
                        setCursor(day)
                      }
                    }}
                    className={cn(
                      'min-h-40 cursor-pointer rounded-xl border p-2.5 text-left transition-colors',
                      isSelected ? 'border-primary/40 bg-soft/50' : 'border-border bg-background/50',
                      isToday && 'ring-1 ring-primary/40',
                    )}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {weekdayLabels[day.getDay() === 0 ? 6 : day.getDay() - 1]}
                    </p>
                    <p className="mt-1 text-lg font-semibold text-foreground">{day.getDate()}</p>
                    <div className="mt-3 space-y-1.5">
                      {dayEvents.length === 0 ? (
                        <p className="text-[11px] text-muted-foreground">No items</p>
                      ) : (
                        dayEvents.map((event) => <EventChip key={event.id} event={event} dense />)
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}

          {view === 'day' ? (
            <div className="space-y-3 p-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-muted-foreground">Selected day</p>
                  <p className="text-lg font-semibold text-foreground">
                    {formatDayTitle(parseDateKey(selectedDate))}
                  </p>
                </div>
                <Button size="sm" onClick={() => setFormOpen(true)}>
                  <Plus /> Create task
                </Button>
              </div>
              {selectedEvents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
                  No deadlines or events on this day.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedEvents.map((event) => (
                    <li key={event.id} className="rounded-xl border border-border bg-background/60 p-3">
                      <EventChip event={event} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </motion.section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">Selected date</h2>
                <p className="text-sm text-muted-foreground">
                  {formatDayTitle(parseDateKey(selectedDate))}
                </p>
              </div>
              <Button size="sm" variant="soft" onClick={() => setFormOpen(true)}>
                <Plus /> Task
              </Button>
            </div>
            {selectedEvents.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
                Nothing scheduled. Create a task for this date.
              </p>
            ) : (
              <ul className="space-y-2">
                {selectedEvents.map((event) => (
                  <li key={event.id}>
                    <EventChip event={event} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <UpcomingEvents events={upcoming} />
        </div>
      </div>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        defaults={{
          dueDate: selectedDate,
          startDate: selectedDate,
          myDay: selectedDate === todayISO(),
        }}
        onSubmit={(draft) => {
          addTask({
            ...draft,
            dueDate: draft.dueDate || selectedDate,
          })
          toast.success('Task created from calendar')
        }}
      />
    </div>
  )
}
