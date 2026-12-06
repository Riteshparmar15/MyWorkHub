import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  formatMonthTitle,
  getMonthGrid,
  isSameDate,
  parseDateKey,
  toDateKey,
} from '@/lib/calendar-utils'
import { cn } from '@/lib/utils'
import { todayISO } from '@/lib/workspace-utils'
import type { Task } from '@/types'

type TaskCalendarViewProps = {
  tasks: Task[]
  onOpenTask: (task: Task) => void
  onCreateOnDate: (date: string) => void
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function TaskCalendarView({
  tasks,
  onOpenTask,
  onCreateOnDate,
}: TaskCalendarViewProps) {
  const [cursor, setCursor] = useState(() => parseDateKey(todayISO()))
  const cells = useMemo(() => getMonthGrid(cursor), [cursor])
  const today = new Date()

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const task of tasks) {
      if (!task.dueDate || task.status === 'archived') continue
      const list = map.get(task.dueDate) ?? []
      list.push(task)
      map.set(task.dueDate, list)
    }
    return map
  }, [tasks])

  return (
    <div className="rounded-lg border border-border bg-card p-3 shadow-card sm:p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-40 text-center text-section-title text-foreground">
            {formatMonthTitle(cursor)}
          </h2>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setCursor(parseDateKey(todayISO()))}
        >
          Today
        </Button>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[540px]">
          <div className="mb-1.5 grid grid-cols-7 gap-1">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1 text-center text-label">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
        {cells.map((day) => {
          const key = toDateKey(day)
          const dayTasks = tasksByDate.get(key) ?? []
          const inMonth = day.getMonth() === cursor.getMonth()
          const isToday = isSameDate(day, today)

          return (
            <div
              key={key}
              className={cn(
                'group min-h-20 rounded-md border p-1.5 sm:min-h-24',
                inMonth
                  ? 'border-border bg-surface-secondary/40'
                  : 'border-transparent bg-muted/20 opacity-60',
                isToday && 'ring-1 ring-brand-teal',
              )}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={cn(
                    'inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium',
                    isToday ? 'bg-primary text-primary-foreground' : 'text-foreground',
                  )}
                >
                  {day.getDate()}
                </span>
                <button
                  type="button"
                  onClick={() => onCreateOnDate(key)}
                  aria-label={`Add task on ${key}`}
                  className="rounded p-0.5 text-muted-foreground opacity-100 transition-ui hover:bg-hover hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
              <div className="space-y-1">
                {dayTasks.slice(0, 2).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onOpenTask(task)}
                    className={cn(
                      'block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-ui',
                      task.status === 'completed'
                        ? 'bg-muted text-muted-foreground line-through'
                        : 'bg-soft text-brand-midnight hover:bg-nav-active dark:text-foreground',
                    )}
                  >
                    {task.title}
                  </button>
                ))}
                {dayTasks.length > 2 ? (
                  <p className="px-1 text-[10px] text-text-muted">+{dayTasks.length - 2} more</p>
                ) : null}
              </div>
            </div>
          )
        })}
          </div>
        </div>
      </div>
    </div>
  )
}
