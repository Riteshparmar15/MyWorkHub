import {
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckSquare,
  FolderClosed,
  FolderKanban,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  NotebookPen,
  ScrollText,
  Settings,
  SunMedium,
  Target,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  description: string
}

export type NavSection = {
  label: string
  items: NavItem[]
}

export const navigation: NavSection[] = [
  {
    label: 'Core',
    items: [
      {
        title: 'Today',
        href: '/',
        icon: LayoutDashboard,
        description: 'Your private modular Bento workspace for today',
      },
      {
        title: 'My Day',
        href: '/my-day',
        icon: SunMedium,
        description: 'Plan and execute today with focus',
      },
      {
        title: 'Inbox',
        href: '/inbox',
        icon: Inbox,
        description: 'Capture ideas and unprocessed items',
      },
      {
        title: 'My Tasks',
        href: '/tasks',
        icon: CheckSquare,
        description: 'Manage all your tasks in one place',
      },
      {
        title: 'Projects',
        href: '/projects',
        icon: FolderKanban,
        description: 'Track projects, progress, and deadlines',
      },
      {
        title: 'Calendar',
        href: '/calendar',
        icon: CalendarDays,
        description: 'See schedules, deadlines, and events',
      },
      {
        title: 'Notes',
        href: '/notes',
        icon: NotebookPen,
        description: 'Capture thoughts, ideas, and references',
      },
      {
        title: 'Files',
        href: '/files',
        icon: FolderClosed,
        description: 'Manage workspace backups, exports, and resources',
      },
    ],
  },
  {
    label: 'Business & Growth',
    items: [
      {
        title: 'Clients',
        href: '/business',
        icon: Briefcase,
        description: 'Manage clients, leads, and follow-ups',
      },
      {
        title: 'Goals & Habits',
        href: '/goals',
        icon: Target,
        description: 'Build momentum with goals and habits',
      },
      {
        title: 'Learning',
        href: '/learning',
        icon: BookOpen,
        description: 'Track skills, courses, and study progress',
      },
      {
        title: 'Work Journal',
        href: '/journal',
        icon: ScrollText,
        description: 'Reflect on your work and daily wins',
      },
    ],
  },
  {
    label: 'Insights & System',
    items: [
      {
        title: 'Reports',
        href: '/analytics',
        icon: BarChart3,
        description: 'Understand your productivity patterns',
      },
      {
        title: 'Settings',
        href: '/settings',
        icon: Settings,
        description: 'Customize your MyWorkHub experience',
      },
      {
        title: 'Help',
        href: '/help',
        icon: HelpCircle,
        description: 'Keyboard shortcuts, sync status, and workspace guide',
      },
    ],
  },
]

export function getPageMeta(pathname: string): NavItem {
  const allItems = navigation.flatMap((section) => section.items)
  const exact = allItems.find((item) => item.href === pathname)
  if (exact) return exact

  // Longest prefix match so /projects/abc maps to Projects, not Dashboard
  const nested = allItems
    .filter((item) => item.href !== '/' && pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]

  return nested ?? allItems[0]
}

export const quickCreateActions = [
  { id: 'task', label: 'New task', href: '/tasks?create=1', description: 'Add a task to your workspace' },
  { id: 'project', label: 'New project', href: '/projects?create=1', description: 'Start a new project' },
  { id: 'note', label: 'New note', href: '/notes?create=1', description: 'Capture a quick note' },
  { id: 'client', label: 'New client', href: '/business?create=1', description: 'Add a client or lead' },
  { id: 'event', label: 'New calendar event', href: '/calendar?create=1', description: 'Schedule an event on your calendar' },
  { id: 'goal', label: 'New goal', href: '/goals?create=1', description: 'Set a new personal goal' },
  { id: 'habit', label: 'New habit', href: '/goals?create=habit', description: 'Track a daily or weekly habit' },
  { id: 'journal', label: 'New journal entry', href: '/journal?create=1', description: 'Log today’s work and reflections' },
] as const
