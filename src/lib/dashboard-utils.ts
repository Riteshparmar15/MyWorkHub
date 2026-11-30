import { addDays, toDateKey } from '@/lib/calendar-utils'
import { priorityRank, todayISO } from '@/lib/workspace-utils'
import type {
  Client,
  Course,
  JournalEntry,
  Note,
  Priority,
  Project,
  Task,
} from '@/types'

export type DashboardRange = 'today' | 'week' | 'month' | 'all'

export const DASHBOARD_RANGE_LABELS: Record<DashboardRange, string> = {
  today: 'Today',
  week: 'Next 7 days',
  month: 'Next 30 days',
  all: 'All upcoming',
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatDashboardDate(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatDashboardTime(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatLoginTime(iso?: string | null) {
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed)
}

export function deriveDisplayName(name?: string | null, email?: string | null): string {
  const trimmedName = name?.trim()
  if (trimmedName) return trimmedName

  const localPart = email?.split('@')[0]?.trim()
  if (!localPart) return 'there'

  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function formatRelativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.max(0, Math.floor(diffMs / 60000))
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(iso))
}

export function formatRelativeDeadline(dateStr: string, today = todayISO()) {
  if (dateStr < today) return 'Overdue'
  if (dateStr === today) return 'Today'
  const tomorrow = toDateKey(addDays(new Date(), 1))
  if (dateStr === tomorrow) return 'Tomorrow'
  const diffDays = Math.round(
    (new Date(`${dateStr}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) /
      86400000,
  )
  if (diffDays <= 7) return `In ${diffDays}d`
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(
    new Date(`${dateStr}T00:00:00`),
  )
}

export function isDateInFutureRange(dateStr: string | null | undefined, range: DashboardRange, today = todayISO()) {
  if (!dateStr) return false
  if (range === 'all') return true
  if (range === 'today') return dateStr <= today
  const days = range === 'week' ? 7 : 30
  const end = toDateKey(addDays(new Date(), days))
  return dateStr <= end
}

export function isTimestampInPastRange(iso: string, range: DashboardRange) {
  if (range === 'all') return true
  const now = Date.now()
  const ts = new Date(iso).getTime()
  if (Number.isNaN(ts)) return false
  const days = range === 'today' ? 1 : range === 'week' ? 7 : 30
  return now - ts <= days * 86400000
}

export type DerivedDeadline = {
  id: string
  sourceId: string
  title: string
  type: 'task' | 'project' | 'client'
  date: string
  relativeLabel: string
  priority: Priority
  href: string
}

export function buildUpcomingDeadlines(
  tasks: Task[],
  projects: Project[],
  clients: Client[],
  range: DashboardRange,
  limit = 6,
): DerivedDeadline[] {
  const today = todayISO()
  const items: DerivedDeadline[] = []

  for (const task of tasks) {
    if (task.status === 'completed' || task.status === 'archived' || !task.dueDate) continue
    if (!isDateInFutureRange(task.dueDate, range, today)) continue
    items.push({
      id: `dl-task-${task.id}`,
      sourceId: task.id,
      title: task.title,
      type: 'task',
      date: task.dueDate,
      relativeLabel: formatRelativeDeadline(task.dueDate, today),
      priority: task.priority,
      href: '/tasks',
    })
  }

  for (const project of projects) {
    if (project.status === 'completed' || project.status === 'archived' || !project.deadline) continue
    if (!isDateInFutureRange(project.deadline, range, today)) continue
    items.push({
      id: `dl-proj-${project.id}`,
      sourceId: project.id,
      title: project.name,
      type: 'project',
      date: project.deadline,
      relativeLabel: formatRelativeDeadline(project.deadline, today),
      priority: project.priority,
      href: `/projects/${project.id}`,
    })
  }

  for (const client of clients) {
    if (client.status === 'completed' || client.status === 'lost' || !client.followUpDate) continue
    if (!isDateInFutureRange(client.followUpDate, range, today)) continue
    items.push({
      id: `dl-client-${client.id}`,
      sourceId: client.id,
      title: `Follow up: ${client.businessName || client.name}`,
      type: 'client',
      date: client.followUpDate,
      relativeLabel: formatRelativeDeadline(client.followUpDate, today),
      priority: client.followUpDate <= today ? 'high' : 'medium',
      href: '/business',
    })
  }

  return items
    .sort((a, b) => a.date.localeCompare(b.date) || priorityRank(a.priority) - priorityRank(b.priority))
    .slice(0, limit)
}

export type DerivedActivity = {
  id: string
  title: string
  detail: string
  timestamp: string
  timeLabel: string
  category: 'task' | 'project' | 'note' | 'journal' | 'client'
  href: string
}

export function buildRecentActivity(
  input: {
    tasks: Task[]
    projects: Project[]
    notes: Note[]
    clients: Client[]
    journalEntries: JournalEntry[]
  },
  range: DashboardRange,
  limit = 6,
): DerivedActivity[] {
  const entries: DerivedActivity[] = []

  for (const task of input.tasks) {
    if (!isTimestampInPastRange(task.updatedAt, range)) continue
    entries.push({
      id: `act-task-${task.id}`,
      title: task.status === 'completed' ? `Completed "${task.title}"` : `Updated "${task.title}"`,
      detail: `${task.category} · ${task.status.replace('_', ' ')}`,
      timestamp: task.updatedAt,
      timeLabel: formatRelativeTime(task.updatedAt),
      category: 'task',
      href: '/tasks',
    })
  }

  for (const project of input.projects) {
    if (!isTimestampInPastRange(project.updatedAt, range)) continue
    entries.push({
      id: `act-proj-${project.id}`,
      title: project.name,
      detail: `Project · ${project.progress}% complete`,
      timestamp: project.updatedAt,
      timeLabel: formatRelativeTime(project.updatedAt),
      category: 'project',
      href: `/projects/${project.id}`,
    })
  }

  for (const note of input.notes) {
    if (!isTimestampInPastRange(note.updatedAt, range)) continue
    entries.push({
      id: `act-note-${note.id}`,
      title: note.title,
      detail: `Note · ${note.category}`,
      timestamp: note.updatedAt,
      timeLabel: formatRelativeTime(note.updatedAt),
      category: 'note',
      href: '/notes',
    })
  }

  for (const client of input.clients) {
    if (!isTimestampInPastRange(client.updatedAt, range)) continue
    entries.push({
      id: `act-client-${client.id}`,
      title: client.businessName || client.name,
      detail: `Client · ${client.status.replace('_', ' ')}`,
      timestamp: client.updatedAt,
      timeLabel: formatRelativeTime(client.updatedAt),
      category: 'client',
      href: '/business',
    })
  }

  for (const journal of input.journalEntries) {
    if (!isTimestampInPastRange(journal.updatedAt, range)) continue
    entries.push({
      id: `act-journal-${journal.id}`,
      title: journal.workDescription,
      detail: `Journal · ${journal.timeSpentMinutes} min`,
      timestamp: journal.updatedAt,
      timeLabel: formatRelativeTime(journal.updatedAt),
      category: 'journal',
      href: '/journal',
    })
  }

  return entries.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit)
}

export function summarizeLearning(courses: Course[]) {
  const active = courses.filter((c) => c.status === 'in_progress')
  const completed = courses.filter((c) => c.status === 'completed')
  const avgProgress = courses.length
    ? Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)
    : 0
  return { active, completed, avgProgress }
}
