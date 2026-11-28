import type {
  ActivityItem,
  DashboardStat,
  DeadlineItem,
  FocusItem,
  GoalSnapshot,
  HabitSnapshot,
  QuickNote,
  WeeklyProductivityPoint,
} from '@/types'

/** Clearly labelled demo dataset for Phase 2. Not synced across devices. */
export const DASHBOARD_DEMO_LABEL = 'Demo data'

export const dashboardStats: DashboardStat[] = [
  {
    id: 'total-tasks',
    label: 'Total tasks',
    value: 48,
    change: '+6 this week',
    trend: 'up',
    helper: 'Across office, freelance, and personal',
    progress: 100,
  },
  {
    id: 'completed-tasks',
    label: 'Completed',
    value: 31,
    change: '65% done',
    trend: 'up',
    helper: 'Including 5 finished today',
    progress: 65,
  },
  {
    id: 'pending-tasks',
    label: 'Pending',
    value: 17,
    change: '4 due today',
    trend: 'neutral',
    helper: '3 marked urgent',
    progress: 35,
  },
  {
    id: 'active-projects',
    label: 'Active projects',
    value: 6,
    change: '2 nearing deadline',
    trend: 'down',
    helper: 'Office + freelance portfolio',
    progress: 72,
  },
]

export const todayFocus: FocusItem[] = [
  {
    id: 'focus-1',
    title: 'Finalize PWMS dashboard layout specs',
    project: 'MyWorkHub',
    priority: 'urgent',
    dueLabel: 'Today · 1:00 PM',
    completed: false,
  },
  {
    id: 'focus-2',
    title: 'Send Nova Labs website proposal draft',
    project: 'Freelance · Nova Labs',
    priority: 'high',
    dueLabel: 'Today · 4:30 PM',
    completed: false,
  },
  {
    id: 'focus-3',
    title: 'Review .NET API module notes',
    project: 'Learning',
    priority: 'medium',
    dueLabel: 'Today · Evening',
    completed: true,
  },
  {
    id: 'focus-4',
    title: 'Prepare standup talking points',
    project: 'Office · Platform Team',
    priority: 'medium',
    dueLabel: 'Tomorrow · 9:30 AM',
    completed: false,
  },
]

export const upcomingDeadlines: DeadlineItem[] = [
  {
    id: 'deadline-1',
    title: 'Nova Labs proposal delivery',
    type: 'client',
    dateLabel: 'Today',
    relativeLabel: 'Due today',
    priority: 'urgent',
  },
  {
    id: 'deadline-2',
    title: 'Sprint review deck',
    type: 'task',
    dateLabel: 'Tomorrow',
    relativeLabel: 'in 1 day',
    priority: 'high',
  },
  {
    id: 'deadline-3',
    title: 'Portfolio redesign milestone',
    type: 'project',
    dateLabel: 'Wed',
    relativeLabel: 'in 3 days',
    priority: 'high',
  },
  {
    id: 'deadline-4',
    title: 'Client follow-up · BrightPath',
    type: 'client',
    dateLabel: 'Thu',
    relativeLabel: 'in 4 days',
    priority: 'medium',
  },
]

export const recentActivity: ActivityItem[] = [
  {
    id: 'activity-1',
    title: 'Completed task',
    detail: 'Synced Figma tokens into the design system checklist',
    timeLabel: '22m ago',
    category: 'task',
  },
  {
    id: 'activity-2',
    title: 'Updated project',
    detail: 'Website redesign moved to 72% progress',
    timeLabel: '1h ago',
    category: 'project',
  },
  {
    id: 'activity-3',
    title: 'Habit logged',
    detail: 'Deep Work session · 90 minutes',
    timeLabel: '2h ago',
    category: 'habit',
  },
  {
    id: 'activity-4',
    title: 'Note pinned',
    detail: 'Ideas for client onboarding checklist',
    timeLabel: '3h ago',
    category: 'note',
  },
  {
    id: 'activity-5',
    title: 'Lead contacted',
    detail: 'BrightPath CRM discovery call scheduled',
    timeLabel: 'Yesterday',
    category: 'client',
  },
]

export const weeklyProductivity: WeeklyProductivityPoint[] = [
  { day: 'Mon', completed: 6, planned: 8 },
  { day: 'Tue', completed: 8, planned: 9 },
  { day: 'Wed', completed: 5, planned: 7 },
  { day: 'Thu', completed: 9, planned: 10 },
  { day: 'Fri', completed: 7, planned: 8 },
  { day: 'Sat', completed: 4, planned: 4 },
  { day: 'Sun', completed: 3, planned: 5 },
]

export const goalSnapshots: GoalSnapshot[] = [
  {
    id: 'goal-1',
    title: 'Ship MyWorkHub Phase 2',
    progress: 68,
    targetLabel: 'This week',
  },
  {
    id: 'goal-2',
    title: 'Complete .NET Web API course',
    progress: 42,
    targetLabel: 'This month',
  },
  {
    id: 'goal-3',
    title: 'Close 2 freelance proposals',
    progress: 50,
    targetLabel: 'This month',
  },
]

export const habitSnapshots: HabitSnapshot[] = [
  { id: 'habit-1', title: 'Deep Work', streak: 12, completedToday: true },
  { id: 'habit-2', title: 'Workout', streak: 5, completedToday: false },
  { id: 'habit-3', title: 'Reading', streak: 8, completedToday: true },
  { id: 'habit-4', title: 'Journal', streak: 3, completedToday: false },
]

export const quickNotes: QuickNote[] = [
  {
    id: 'note-1',
    title: 'Dashboard widget ideas',
    preview: 'Keep greeting short. Prefer progress rings over dense tables on mobile.',
    updatedLabel: 'Just now',
    pinned: true,
  },
  {
    id: 'note-2',
    title: 'Nova Labs discovery notes',
    preview: 'They want booking flow, CMS, and analytics in phase one.',
    updatedLabel: '1h ago',
  },
  {
    id: 'note-3',
    title: 'Weekend learning plan',
    preview: 'Finish EF Core module, then practice JWT auth endpoints.',
    updatedLabel: 'Yesterday',
  },
]

export const motivationalMessages = [
  'Small focused blocks beat scattered hustle. Protect your next hour.',
  'Clarity first. Finish one high-impact task before opening more tabs.',
  'Your pace is enough. Make the next move count.',
  'Progress compounds. Keep the streak honest and visible.',
]

export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function formatDashboardDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}
