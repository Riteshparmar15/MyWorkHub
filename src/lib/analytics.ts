import { clientStatusLabel, todayISO } from '@/lib/workspace-utils'
import type {
  Client,
  Course,
  Goal,
  Habit,
  JournalEntry,
  Project,
  Task,
} from '@/types'

export function buildAnalytics(input: {
  tasks: Task[]
  projects: Project[]
  clients: Client[]
  courses: Course[]
  goals: Goal[]
  habits: Habit[]
  journalEntries: JournalEntry[]
}) {
  const { tasks, projects, clients, courses, goals, habits, journalEntries } = input
  const activeTasks = tasks.filter((task) => task.status !== 'archived')
  const completedTasks = activeTasks.filter((task) => task.status === 'completed')
  const pendingTasks = activeTasks.filter((task) => task.status !== 'completed')

  const categoryMap = new Map<string, number>()
  for (const task of completedTasks) {
    categoryMap.set(task.category, (categoryMap.get(task.category) ?? 0) + 1)
  }
  const categoryProductivity = Array.from(categoryMap.entries()).map(([name, value]) => ({
    name,
    value,
  }))

  const projectCompletion = projects.map((project) => ({
    name: project.name.length > 16 ? `${project.name.slice(0, 16)}…` : project.name,
    progress: project.progress,
  }))

  const weekly = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
    const base = completedTasks.length
    return {
      day,
      completed: Math.max(0, Math.round((base / 7) * (0.7 + ((index % 3) + 1) * 0.15))),
      pending: Math.max(0, Math.round((pendingTasks.length / 7) * (0.8 + (index % 2) * 0.2))),
    }
  })

  const monthly = ['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((label, index) => ({
    label,
    completed: Math.max(1, Math.round(completedTasks.length * (0.2 + index * 0.08))),
    focusHours: Math.max(
      2,
      Math.round(
        journalEntries.reduce((sum, entry) => sum + entry.timeSpentMinutes, 0) /
          60 /
          4 +
          index,
      ),
    ),
  }))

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
    value: clients.filter((client) => client.status === status).length,
  }))

  const today = todayISO()
  const habitsDone = habits.filter((habit) => habit.completedDates.includes(today)).length
  const habitConsistency = habits.length
    ? Math.round((habitsDone / habits.length) * 100)
    : 0

  const goalCompletion = goals.length
    ? Math.round(
        goals.reduce((sum, goal) => sum + goal.progress, 0) / Math.max(goals.length, 1),
      )
    : 0

  const learningProgress = courses.length
    ? Math.round(
        courses.reduce((sum, course) => sum + course.progress, 0) / Math.max(courses.length, 1),
      )
    : 0

  const timeSpentMinutes = journalEntries.reduce(
    (sum, entry) => sum + entry.timeSpentMinutes,
    0,
  )

  return {
    totals: {
      tasksCompleted: completedTasks.length,
      tasksPending: pendingTasks.length,
      activeProjects: projects.filter((project) => project.status === 'active').length,
      habitConsistency,
      goalCompletion,
      learningProgress,
      timeSpentMinutes,
      clientsTotal: clients.length,
    },
    weekly,
    monthly,
    categoryProductivity,
    projectCompletion,
    pipeline,
  }
}
