export type ThemeMode = 'light' | 'dark' | 'system'

export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'archived'
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived'
export type ClientStatus =
  | 'new_lead'
  | 'contacted'
  | 'interested'
  | 'proposal_sent'
  | 'active_client'
  | 'completed'
  | 'lost'

export type TaskCategory =
  | 'Office'
  | 'Freelance'
  | 'Personal'
  | 'Learning'
  | 'Business'

export type ProjectCategory =
  | 'Office'
  | 'Freelance'
  | 'Personal'
  | 'Learning'
  | 'Business'

export type Task = {
  id: string
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  category: TaskCategory
  projectId: string | null
  clientId?: string | null
  dueDate: string | null
  startDate: string | null
  createdAt: string
  updatedAt: string
  myDay?: boolean
}

export type Project = {
  id: string
  name: string
  description: string
  category: ProjectCategory
  status: ProjectStatus
  priority: Priority
  progress: number
  startDate: string
  deadline: string | null
  createdAt: string
  updatedAt: string
}

export type InboxItemType = 'task' | 'idea' | 'note' | 'reminder' | 'thought'

export type InboxItem = {
  id: string
  content: string
  createdAt: string
  itemType?: InboxItemType
  priority: Priority | null
  category: TaskCategory | null
  projectId: string | null
  dueDate?: string | null
  archived: boolean
}

export type TimeBlock = {
  id: string
  title: string
  start: string
  end: string
  type: 'focus' | 'meeting' | 'break' | 'admin'
}

export type DashboardStat = {
  id: string
  label: string
  value: number
  change: string
  trend: 'up' | 'down' | 'neutral'
  helper: string
  /** 0–100 optional progress for ring/bar on metric cards */
  progress?: number
}

export type FocusItem = {
  id: string
  title: string
  project: string
  priority: Priority
  dueLabel: string
  completed: boolean
}

export type DeadlineItem = {
  id: string
  title: string
  type: 'task' | 'project' | 'client'
  dateLabel: string
  /** Relative phrasing e.g. "in 2 days", "Tomorrow" */
  relativeLabel?: string
  priority: Priority
}

export type ActivityItem = {
  id: string
  title: string
  detail: string
  timeLabel: string
  category: 'task' | 'project' | 'note' | 'habit' | 'client'
}

export type WeeklyProductivityPoint = {
  day: string
  completed: number
  planned: number
}

export type GoalSnapshot = {
  id: string
  title: string
  progress: number
  targetLabel: string
}

export type HabitSnapshot = {
  id: string
  title: string
  streak: number
  completedToday: boolean
}

export type QuickNote = {
  id: string
  title: string
  preview: string
  updatedLabel: string
  pinned?: boolean
}

export type TaskDraft = {
  title: string
  description: string
  priority: Priority
  status: TaskStatus
  category: TaskCategory
  projectId: string | null
  clientId?: string | null
  dueDate: string | null
  startDate: string | null
  myDay?: boolean
}

export type ProjectDraft = {
  name: string
  description: string
  category: ProjectCategory
  status: ProjectStatus
  priority: Priority
  progress: number
  startDate: string
  deadline: string | null
}

export type NoteCategory =
  | 'Ideas'
  | 'Work'
  | 'Learning'
  | 'Clients'
  | 'Personal'
  | 'Reference'

export type Note = {
  id: string
  title: string
  content: string
  category: NoteCategory
  tags: string[]
  pinned: boolean
  projectId?: string | null
  createdAt: string
  updatedAt: string
}

export type NoteDraft = {
  title: string
  content: string
  category: NoteCategory
  tags: string[]
  pinned: boolean
  projectId?: string | null
}

export type CalendarEventType = 'task' | 'project' | 'event'

export type CalendarEvent = {
  id: string
  title: string
  date: string
  type: CalendarEventType
  priority?: Priority
  description?: string
  sourceId?: string
}

export type ContactHistoryItem = {
  id: string
  date: string
  summary: string
}

export type Client = {
  id: string
  name: string
  businessName: string
  email: string
  phone: string
  website: string
  status: ClientStatus
  leadSource: string
  followUpDate: string | null
  notes: string
  projectIds: string[]
  contactHistory: ContactHistoryItem[]
  createdAt: string
  updatedAt: string
}

export type ClientDraft = Omit<Client, 'id' | 'createdAt' | 'updatedAt' | 'contactHistory'> & {
  contactHistory?: ContactHistoryItem[]
}

export type LearningCategory =
  | 'Programming'
  | 'Backend Development'
  | 'Frontend Development'
  | 'AI & Automation'
  | 'Business'
  | 'Communication'
  | 'Personal Development'

export type LearningStatus = 'not_started' | 'in_progress' | 'completed' | 'paused'

export type Course = {
  id: string
  title: string
  provider?: string
  category: LearningCategory
  status: LearningStatus
  progress: number
  totalLessons?: number
  completedLessons?: number
  startDate: string | null
  targetDate: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

export type CourseDraft = Omit<Course, 'id' | 'createdAt' | 'updatedAt'>

export type Skill = {
  id: string
  name: string
  category: LearningCategory
  level: number
}

export type StudySession = {
  id: string
  courseId: string | null
  title: string
  minutes: number
  date: string
  notes: string
}

export type GoalHorizon = 'daily' | 'weekly' | 'monthly' | 'long_term'
export type GoalStatus = 'active' | 'completed' | 'paused' | 'abandoned'

export type Goal = {
  id: string
  title: string
  description: string
  horizon: GoalHorizon
  status: GoalStatus
  progress: number
  deadline: string | null
  createdAt: string
  updatedAt: string
}

export type GoalDraft = Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>

export type HabitFrequency = 'daily' | 'weekly'

export type Habit = {
  id: string
  title: string
  frequency: HabitFrequency
  streak: number
  completedDates: string[]
  createdAt: string
  updatedAt: string
}

export type HabitDraft = {
  title: string
  frequency: HabitFrequency
}

export type JournalCategory = 'Office' | 'Freelance' | 'Learning' | 'Personal' | 'Business'

export type JournalEntry = {
  id: string
  date: string
  workDescription: string
  category: JournalCategory
  projectId: string | null
  taskId: string | null
  timeSpentMinutes: number
  achievements: string
  challenges: string
  lessonsLearned?: string
  tomorrowPriorities?: string
  notes: string
  createdAt: string
  updatedAt: string
}

export type JournalDraft = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>

export type LearningResource = {
  id: string
  title: string
  url: string
  category: LearningCategory
  courseId: string | null
  notes: string
  completed: boolean
  createdAt: string
}

export type NotificationState = {
  readIds: string[]
  dismissedIds: string[]
}

export type WorkspaceSnapshot = {
  version: number
  exportedAt: string
  tasks: Task[]
  projects: Project[]
  inbox: InboxItem[]
  notes: Note[]
  clients: Client[]
  courses: Course[]
  skills: Skill[]
  studySessions: StudySession[]
  goals: Goal[]
  habits: Habit[]
  journalEntries: JournalEntry[]
  settings?: {
    profileName: string
    profileEmail: string
    profileRole: string
    defaultTaskPriority: Priority
    notificationsEnabled: boolean
    emailDigest: boolean
    reminderSound: boolean
    compactMode: boolean
    showDemoBadges: boolean
  }
}
