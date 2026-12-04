import type { Client, Priority, Project, ProjectStatus, Task, TaskStatus } from '@/types'

export const TASK_CATEGORIES = [
  'Office',
  'Freelance',
  'Personal',
  'Learning',
  'Business',
] as const

export const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent']

export const TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'completed', 'archived']

export const PROJECT_STATUSES: ProjectStatus[] = [
  'planning',
  'active',
  'on_hold',
  'completed',
  'archived',
]

export const NOTE_CATEGORIES = [
  'Ideas',
  'Work',
  'Learning',
  'Clients',
  'Personal',
  'Reference',
] as const

export const CLIENT_STATUSES = [
  'new_lead',
  'contacted',
  'interested',
  'proposal_sent',
  'active_client',
  'completed',
  'lost',
] as const

export const LEARNING_CATEGORIES = [
  'Programming',
  'Backend Development',
  'Frontend Development',
  'AI & Automation',
  'Business',
  'Communication',
  'Personal Development',
] as const

export const LEARNING_STATUSES = [
  'not_started',
  'in_progress',
  'completed',
  'paused',
] as const

export const GOAL_HORIZONS = ['daily', 'weekly', 'monthly', 'long_term'] as const

export const GOAL_STATUSES = ['active', 'completed', 'paused', 'abandoned'] as const

export const JOURNAL_CATEGORIES = [
  'Office',
  'Freelance',
  'Learning',
  'Personal',
  'Business',
] as const

export function clientStatusLabel(status: string) {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function createId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function isSameDay(date: string | null | undefined, compare = todayISO()) {
  if (!date) return false
  return date.slice(0, 10) === compare
}

export function formatDisplayDate(date: string | null | undefined) {
  if (!date) return 'No date'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export function formatShortDate(date: string | null | undefined) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(date))
}

export function getProjectName(projects: Project[], projectId: string | null) {
  if (!projectId) return 'No project'
  return projects.find((project) => project.id === projectId)?.name ?? 'Unknown project'
}

export function getClientLabel(client: Pick<Client, 'name' | 'businessName'>) {
  return client.businessName || client.name
}

export function getClientName(clients: Client[], clientId: string | null | undefined) {
  if (!clientId) return 'No client'
  const match = clients.find((client) => client.id === clientId)
  return match ? getClientLabel(match) : 'Unknown client'
}

export function getTaskProgress(tasks: Task[]) {
  const active = tasks.filter((task) => task.status !== 'archived')
  if (active.length === 0) return 0
  const completed = active.filter((task) => task.status === 'completed').length
  return Math.round((completed / active.length) * 100)
}

export function statusLabel(status: string) {
  return status
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function priorityRank(priority: Priority) {
  return { urgent: 0, high: 1, medium: 2, low: 3 }[priority]
}
