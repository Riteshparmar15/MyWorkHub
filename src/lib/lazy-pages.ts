import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

type PageModule = { default?: ComponentType; [key: string]: unknown }

function lazyNamed<T extends string>(
  loader: () => Promise<PageModule>,
  exportName: T,
): LazyExoticComponent<ComponentType> {
  return lazy(async () => {
    const mod = await loader()
    const Component = (mod[exportName] ?? mod.default) as ComponentType
    return { default: Component }
  })
}

export const DashboardPage = lazyNamed(() => import('@/pages/Dashboard'), 'DashboardPage')
export const MyDayPage = lazyNamed(() => import('@/pages/MyDay'), 'MyDayPage')
export const InboxPage = lazyNamed(() => import('@/pages/Inbox'), 'InboxPage')
export const TasksPage = lazyNamed(() => import('@/pages/Tasks'), 'TasksPage')
export const ProjectsPage = lazyNamed(() => import('@/pages/Projects'), 'ProjectsPage')
export const ProjectDetailPage = lazyNamed(
  () => import('@/pages/Projects/ProjectDetail'),
  'ProjectDetailPage',
)
export const CalendarPage = lazyNamed(() => import('@/pages/Calendar'), 'CalendarPage')
export const NotesPage = lazyNamed(() => import('@/pages/Notes'), 'NotesPage')
export const BusinessClientsPage = lazyNamed(
  () => import('@/pages/BusinessClients'),
  'BusinessClientsPage',
)
export const LearningPage = lazyNamed(() => import('@/pages/Learning'), 'LearningPage')
export const GoalsHabitsPage = lazyNamed(() => import('@/pages/GoalsHabits'), 'GoalsHabitsPage')
export const WorkJournalPage = lazyNamed(() => import('@/pages/WorkJournal'), 'WorkJournalPage')
export const AnalyticsPage = lazyNamed(() => import('@/pages/Analytics'), 'AnalyticsPage')
export const FilesPage = lazyNamed(() => import('@/pages/Files'), 'FilesPage')
export const HelpPage = lazyNamed(() => import('@/pages/Help'), 'HelpPage')
export const SettingsPage = lazyNamed(() => import('@/pages/Settings'), 'SettingsPage')

/** Prefetch map for hover-intent navigation (keeps first paint small, nav instant after). */
export const pagePrefetchers: Record<string, () => void> = {
  '/': () => void import('@/pages/Dashboard'),
  '/my-day': () => void import('@/pages/MyDay'),
  '/inbox': () => void import('@/pages/Inbox'),
  '/tasks': () => void import('@/pages/Tasks'),
  '/projects': () => void import('@/pages/Projects'),
  '/calendar': () => void import('@/pages/Calendar'),
  '/notes': () => void import('@/pages/Notes'),
  '/business': () => void import('@/pages/BusinessClients'),
  '/learning': () => void import('@/pages/Learning'),
  '/goals': () => void import('@/pages/GoalsHabits'),
  '/journal': () => void import('@/pages/WorkJournal'),
  '/analytics': () => void import('@/pages/Analytics'),
  '/files': () => void import('@/pages/Files'),
  '/help': () => void import('@/pages/Help'),
  '/settings': () => void import('@/pages/Settings'),
}

export function prefetchRoute(href: string) {
  const base = href.split('?')[0]
  const exact = pagePrefetchers[base]
  if (exact) {
    exact()
    return
  }
  if (base.startsWith('/projects/')) {
    void import('@/pages/Projects/ProjectDetail')
  }
}
