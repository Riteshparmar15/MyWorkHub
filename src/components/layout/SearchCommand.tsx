import { Search } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useSidebar } from '@/hooks/useSidebar'
import { prefetchRoute } from '@/lib/lazy-pages'
import { navigation, quickCreateActions } from '@/lib/navigation'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'

type SearchCommandProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type SearchResult = {
  id: string
  title: string
  description: string
  href?: string
  action?: () => void
  group: string
}

const GROUP_ORDER = [
  'Quick create',
  'Actions',
  'Pages',
  'Tasks',
  'Projects',
  'Inbox',
  'Calendar',
  'Notes',
  'Goals & Habits',
  'Clients',
  'Learning',
  'Journal',
] as const

export function SearchCommand({ open, onOpenChange }: SearchCommandProps) {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { toggleCollapsed } = useSidebar()
  const {
    tasks,
    projects,
    inbox,
    calendarEvents,
    notes,
    goals,
    habits,
    clients,
    courses,
    learningResources,
    journalEntries,
  } = useWorkspace()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const resources = learningResources

    const pages: SearchResult[] = navigation.flatMap((section) =>
      section.items.map((item) => ({
        id: `page-${item.href}`,
        title: item.title,
        description: item.description,
        href: item.href,
        group: 'Pages',
      })),
    )

    const quickCreates: SearchResult[] = quickCreateActions.map((action) => ({
      id: `create-${action.id}`,
      title: action.label,
      description: action.description,
      href: action.href,
      group: 'Quick create',
    }))

    const commonActions: SearchResult[] = [
      {
        id: 'action-theme-light',
        title: 'Switch to Light theme',
        description: 'Appearance · Theme',
        action: () => setTheme('light'),
        group: 'Actions',
      },
      {
        id: 'action-theme-dark',
        title: 'Switch to Dark theme',
        description: 'Appearance · Theme',
        action: () => setTheme('dark'),
        group: 'Actions',
      },
      {
        id: 'action-theme-system',
        title: 'Use System theme',
        description: 'Appearance · Theme',
        action: () => setTheme('system'),
        group: 'Actions',
      },
      {
        id: 'action-toggle-sidebar',
        title: 'Toggle sidebar width',
        description: 'Layout · Expand or collapse sidebar',
        action: () => toggleCollapsed(),
        group: 'Actions',
      },
    ]

    const taskResults: SearchResult[] = tasks.map((task) => ({
      id: `task-${task.id}`,
      title: task.title,
      description: `${task.status.replace('_', ' ')} · ${task.category}`,
      href: '/tasks',
      group: 'Tasks',
    }))

    const projectResults: SearchResult[] = projects.map((project) => ({
      id: `project-${project.id}`,
      title: project.name,
      description: project.description || `${project.status} · ${project.category}`,
      href: `/projects/${project.id}`,
      group: 'Projects',
    }))

    const inboxResults: SearchResult[] = inbox
      .filter((item) => !item.archived)
      .map((item) => ({
        id: `inbox-${item.id}`,
        title: item.content,
        description: `Inbox · ${item.itemType}`,
        href: '/inbox',
        group: 'Inbox',
      }))

    const calendarResults: SearchResult[] = calendarEvents.map((ev) => ({
      id: `cal-${ev.id}`,
      title: ev.title,
      description: `${ev.date} · ${ev.type}`,
      href: '/calendar',
      group: 'Calendar',
    }))

    const noteResults: SearchResult[] = notes.map((note) => ({
      id: `note-${note.id}`,
      title: note.title,
      description: note.content.slice(0, 80) || note.category,
      href: '/notes',
      group: 'Notes',
    }))

    const goalHabitResults: SearchResult[] = [
      ...goals.map((goal) => ({
        id: `goal-${goal.id}`,
        title: goal.title,
        description: `Goal · ${goal.status} · ${goal.progress}%`,
        href: '/goals',
        group: 'Goals & Habits',
      })),
      ...habits.map((habit) => ({
        id: `habit-${habit.id}`,
        title: habit.title,
        description: `Habit · ${habit.frequency} · ${habit.streak} streak`,
        href: '/goals',
        group: 'Goals & Habits',
      })),
    ]

    const clientResults: SearchResult[] = clients.map((client) => ({
      id: `client-${client.id}`,
      title: client.businessName,
      description: `${client.name} · ${client.status.replace('_', ' ')}`,
      href: '/business',
      group: 'Clients',
    }))

    const learningResults: SearchResult[] = [
      ...courses.map((course) => ({
        id: `course-${course.id}`,
        title: course.title,
        description: `Course · ${course.category} · ${course.progress}%`,
        href: '/learning',
        group: 'Learning',
      })),
      ...resources.map((res) => ({
        id: `resource-${res.id}`,
        title: res.title,
        description: `Resource · ${res.category}`,
        href: '/learning',
        group: 'Learning',
      })),
    ]

    const journalResults: SearchResult[] = journalEntries.map((entry) => ({
      id: `journal-${entry.id}`,
      title: entry.workDescription,
      description: `${entry.date} · ${entry.category} · ${entry.timeSpentMinutes} min`,
      href: '/journal',
      group: 'Journal',
    }))

    const all = [
      ...quickCreates,
      ...commonActions,
      ...pages,
      ...taskResults,
      ...projectResults,
      ...inboxResults,
      ...calendarResults,
      ...noteResults,
      ...goalHabitResults,
      ...clientResults,
      ...learningResults,
      ...journalResults,
    ]

    const filtered = !q
      ? all
          .filter(
            (item) =>
              item.group === 'Quick create' ||
              item.group === 'Actions' ||
              item.group === 'Pages',
          )
          .slice(0, 18)
      : all
          .filter(
            (item) =>
              item.title.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.group.toLowerCase().includes(q),
          )
          .slice(0, 28)

    return filtered.sort(
      (a, b) =>
        GROUP_ORDER.indexOf(a.group as (typeof GROUP_ORDER)[number]) -
        GROUP_ORDER.indexOf(b.group as (typeof GROUP_ORDER)[number]),
    )
  }, [
    query,
    tasks,
    projects,
    inbox,
    calendarEvents,
    notes,
    goals,
    habits,
    clients,
    courses,
    learningResources,
    journalEntries,
    setTheme,
    toggleCollapsed,
  ])

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>()
    for (const item of results) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return GROUP_ORDER.map((group) => ({ group, items: map.get(group) ?? [] })).filter(
      (entry) => entry.items.length > 0,
    )
  }, [results])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIndex(0)
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const openRef = useRef(open)
  openRef.current = open

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!openRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onOpenChange])

  const runItem = (item: SearchResult) => {
    if (item.action) {
      item.action()
      onOpenChange(false)
      return
    }
    if (item.href) {
      prefetchRoute(item.href)
      navigate(item.href)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Search MyWorkHub</DialogTitle>
          <DialogDescription>
            Jump to pages, tasks, projects, notes, clients, learning, journal, or actions
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search records, pages, or run an action..."
            className="h-11 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            aria-autocomplete="list"
            aria-controls="search-command-results"
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((index) => Math.min(index + 1, Math.max(results.length - 1, 0)))
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((index) => Math.max(index - 1, 0))
              }
              if (event.key === 'Enter' && results[activeIndex]) {
                event.preventDefault()
                runItem(results[activeIndex])
              }
            }}
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>
        <div id="search-command-results" className="max-h-80 overflow-y-auto p-1.5" role="listbox">
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-body text-muted-foreground">
              No matches. Try a page, task, project, note, client, or action.
            </p>
          ) : (
            grouped.map(({ group, items }) => (
              <div key={group} className="mb-1">
                <p className="text-label px-2.5 py-1.5">{group}</p>
                {items.map((item) => {
                  const index = results.findIndex((result) => result.id === item.id)
                  const isActive = index === activeIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => {
                        setActiveIndex(index)
                        if (item.href) prefetchRoute(item.href)
                      }}
                      onClick={() => runItem(item)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left transition-ui',
                        isActive ? 'bg-nav-active' : 'hover:bg-hover',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>
        <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
          <span className="hidden sm:inline">
            ↑↓ navigate · Enter run · Ctrl/Cmd+K toggle · ? shortcuts
          </span>
          <span className="sm:hidden">Enter to open · Esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

type SearchTriggerProps = {
  onOpen: () => void
}

export function SearchTrigger({ onOpen }: SearchTriggerProps) {
  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/i.test(navigator.platform)

  return (
    <Button
      variant="outline"
      onClick={onOpen}
      className="h-9 w-full max-w-sm justify-start gap-2 rounded-md border-border bg-card px-3 text-muted-foreground shadow-none hover:bg-hover"
    >
      <Search className="h-4 w-4 shrink-0" />
      <span className="flex-1 truncate text-left text-[13px]">Search workspace...</span>
      <kbd className="hidden items-center gap-1 rounded border border-border bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
        {isMac ? '⌘K' : 'Ctrl K'}
      </kbd>
    </Button>
  )
}
