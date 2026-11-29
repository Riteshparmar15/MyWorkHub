import { addDays, localTodayKey, parseDateKey, toDateKey } from '@/lib/calendar-utils'
import { clientStatusLabel, getTaskProgress } from '@/lib/workspace-utils'
import type {
  Client,
  Course,
  Habit,
  Project,
  StudySession,
  Task,
} from '@/types'

export type AnalyticsRangePreset = '7d' | '30d' | '90d' | 'custom'

export type AnalyticsRange = {
  preset: AnalyticsRangePreset
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
}

export function resolveAnalyticsRange(
  preset: AnalyticsRangePreset,
  customStart?: string,
  customEnd?: string,
): AnalyticsRange {
  const endDate = localTodayKey()
  if (preset === 'custom' && customStart && customEnd) {
    return customStart <= customEnd
      ? { preset, startDate: customStart, endDate: customEnd }
      : { preset, startDate: customEnd, endDate: customStart }
  }
  const days = preset === '7d' ? 6 : preset === '30d' ? 29 : 89
  const startDate = toDateKey(addDays(parseDateKey(endDate), -days))
  return { preset, startDate, endDate }
}

function inDateRange(dateStr: string | null | undefined, range: AnalyticsRange) {
  if (!dateStr) return false
  const key = dateStr.slice(0, 10)
  return key >= range.startDate && key <= range.endDate
}

function buildDateBuckets(range: AnalyticsRange): string[] {
  const start = parseDateKey(range.startDate)
  const end = parseDateKey(range.endDate)
  const keys: string[] = []
  const maxDays = 92
  let cursor = new Date(start)
  while (cursor <= end && keys.length < maxDays) {
    keys.push(toDateKey(cursor))
    cursor = addDays(cursor, 1)
  }
  return keys
}

export function buildRealAnalytics(
  input: {
    tasks: Task[]
    projects: Project[]
    clients: Client[]
    courses: Course[]
    habits: Habit[]
    studySessions: StudySession[]
  },
  range: AnalyticsRange,
) {
  const { tasks, projects, clients, courses, habits, studySessions } = input
  const today = localTodayKey()

  // 1. Tasks
  const activeTasks = tasks.filter((t) => t.status !== 'archived')
  const createdInRange = activeTasks.filter((t) => inDateRange(t.createdAt, range))
  const completedInRange = activeTasks.filter(
    (t) => t.status === 'completed' && inDateRange(t.updatedAt, range),
  )
  const overdueTasks = activeTasks.filter(
    (t) => t.status !== 'completed' && Boolean(t.dueDate) && (t.dueDate as string) < today,
  )

  const buckets = buildDateBuckets(range)
  const useWeeklyGrouping = buckets.length > 31

  const taskTrend = useWeeklyGrouping
    ? (() => {
        const weeks = new Map<string, { label: string; created: number; completed: number }>()
        for (const key of buckets) {
          const weekIndex = Math.floor(buckets.indexOf(key) / 7) + 1
          const weekKey = `W${weekIndex}`
          if (!weeks.has(weekKey)) {
            weeks.set(weekKey, { label: weekKey, created: 0, completed: 0 })
          }
        }
        for (const task of createdInRange) {
          const idx = buckets.indexOf(task.createdAt.slice(0, 10))
          if (idx >= 0) {
            const w = weeks.get(`W${Math.floor(idx / 7) + 1}`)
            if (w) w.created += 1
          }
        }
        for (const task of completedInRange) {
          const idx = buckets.indexOf(task.updatedAt.slice(0, 10))
          if (idx >= 0) {
            const w = weeks.get(`W${Math.floor(idx / 7) + 1}`)
            if (w) w.completed += 1
          }
        }
        return Array.from(weeks.values())
      })()
    : buckets.map((key) => ({
        label: key.slice(5), // MM-DD
        created: createdInRange.filter((t) => t.createdAt.slice(0, 10) === key).length,
        completed: completedInRange.filter((t) => t.updatedAt.slice(0, 10) === key).length,
      }))

  // 2. Projects
  const activeProjects = projects.filter((p) => p.status === 'active')
  const completedProjects = projects.filter((p) => p.status === 'completed')
  const projectProgress = projects
    .filter((p) => p.status !== 'archived')
    .map((project) => {
      const linked = tasks.filter(
        (t) => t.projectId === project.id && t.status !== 'archived',
      )
      return {
        name: project.name.length > 18 ? `${project.name.slice(0, 18)}…` : project.name,
        progress: getTaskProgress(linked),
        taskCount: linked.length,
      }
    })

  // 3. Learning
  const sessionsInRange = studySessions.filter((s) => inDateRange(s.date, range))
  const studyMinutesInRange = sessionsInRange.reduce((sum, s) => sum + s.minutes, 0)
  const completedLessons = courses.reduce((sum, c) => sum + (c.completedLessons ?? 0), 0)
  const completedCoursesCount = courses.filter((c) => c.status === 'completed').length

  // 4. Habits
  const habitBuckets = buckets.slice(-7)
  const habitConsistency = habitBuckets.map((key) => ({
    day: key.slice(5),
    completed: habits.filter((h) => h.completedDates.includes(key)).length,
  }))
  const totalPossibleHabitChecks = habits.length * Math.max(buckets.length, 1)
  const actualHabitChecks = habits.reduce(
    (sum, h) => sum + h.completedDates.filter((d) => inDateRange(d, range)).length,
    0,
  )
  const habitCompletionRate =
    totalPossibleHabitChecks > 0
      ? Math.round((actualHabitChecks / totalPossibleHabitChecks) * 100)
      : 0

  const habitHistory = habits.map((habit) => ({
    id: habit.id,
    title: habit.title,
    streak: habit.streak,
    completionsInRange: habit.completedDates.filter((d) => inDateRange(d, range)).length,
  }))

  // 5. Business
  const pipeline = [
    'new_lead',
    'contacted',
    'interested',
    'proposal_sent',
    'active_client',
    'completed',
    'lost',
  ].map((status) => ({
    name: clientStatusLabel(status),
    count: clients.filter((c) => c.status === status).length,
  }))
  const followUpsInRange = clients.filter((c) => inDateRange(c.followUpDate, range)).length
  const wonLeads = clients.filter(
    (c) => c.status === 'active_client' || c.status === 'completed',
  ).length
  const lostLeads = clients.filter((c) => c.status === 'lost').length

  return {
    tasks: {
      createdCount: createdInRange.length,
      completedCount: completedInRange.length,
      overdueCount: overdueTasks.length,
      trend: taskTrend,
    },
    projects: {
      activeCount: activeProjects.length,
      completedCount: completedProjects.length,
      progressList: projectProgress,
    },
    learning: {
      completedLessons,
      completedCourses: completedCoursesCount,
      sessionsCount: sessionsInRange.length,
      studyMinutes: studyMinutesInRange,
    },
    habits: {
      completionRate: habitCompletionRate,
      weeklyConsistency: habitConsistency,
      history: habitHistory,
    },
    business: {
      totalClients: clients.length,
      followUpsInRange,
      wonLeads,
      lostLeads,
      pipeline,
    },
  }
}
