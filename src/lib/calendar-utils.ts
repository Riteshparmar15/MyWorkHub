import type { CalendarEvent, Priority, Project, Task, TaskCategory } from '@/types'

export type CalendarView = 'month' | 'week' | 'day' | 'agenda'

export type EnrichedCalendarEvent = CalendarEvent & {
  projectId?: string | null
  category?: TaskCategory | null
}

export function localTodayKey() {
  return toDateKey(new Date())
}

export function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function startOfWeek(date: Date) {
  const next = new Date(date)
  const day = next.getDay()
  const diff = day === 0 ? -6 : 1 - day
  next.setDate(next.getDate() + diff)
  next.setHours(0, 0, 0, 0)
  return next
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + amount)
  return next
}

export function isSameDate(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function formatMonthTitle(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatWeekRange(date: Date) {
  const start = startOfWeek(date)
  const end = addDays(start, 6)
  const startLabel = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(start)
  const endLabel = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(end)
  return `${startLabel} – ${endLabel}`
}

export function formatDayTitle(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function getMonthGrid(date: Date) {
  const first = startOfMonth(date)
  const gridStart = startOfWeek(first)
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index))
}

export function getWeekDays(date: Date) {
  const start = startOfWeek(date)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function buildCalendarEvents(
  tasks: Task[],
  projects: Project[],
  standalone: CalendarEvent[] = [],
): EnrichedCalendarEvent[] {
  const taskEvents: EnrichedCalendarEvent[] = tasks
    .filter((task) => task.dueDate && task.status !== 'archived')
    .map((task) => ({
      id: `cal_task_${task.id}`,
      title: task.title,
      date: task.dueDate as string,
      type: 'task',
      priority: task.priority,
      description: task.description,
      sourceId: task.id,
      projectId: task.projectId,
      category: task.category,
    }))

  const projectEvents: EnrichedCalendarEvent[] = projects
    .filter((project) => project.deadline && project.status !== 'archived')
    .map((project) => ({
      id: `cal_proj_${project.id}`,
      title: project.name,
      date: project.deadline as string,
      type: 'project',
      priority: project.priority,
      description: project.description,
      sourceId: project.id,
      projectId: project.id,
      category: project.category,
    }))

  return [...standalone, ...taskEvents, ...projectEvents].sort((a, b) =>
    a.date.localeCompare(b.date),
  )
}

export function eventsForDate(events: EnrichedCalendarEvent[], dateKey: string) {
  return events.filter((event) => event.date === dateKey)
}

export function upcomingEvents(
  events: EnrichedCalendarEvent[],
  from = localTodayKey(),
  limit = 8,
) {
  return events.filter((event) => event.date >= from).slice(0, limit)
}

export function eventTypeLabel(type: CalendarEvent['type']) {
  if (type === 'task') return 'Task deadline'
  if (type === 'project') return 'Project deadline'
  return 'Event'
}

export function priorityTone(priority?: Priority) {
  if (priority === 'urgent') return 'danger'
  if (priority === 'high') return 'warning'
  if (priority === 'medium') return 'info'
  return 'default'
}
