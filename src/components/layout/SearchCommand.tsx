import { Search } from 'lucide-react'
import { useTheme } from 'next-themes'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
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
import {
  computeNextSearchIndex,
  scrollSearchOptionIntoView,
} from '@/lib/search-command-utils'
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
    const map = new Map<string, Array<{ item: SearchResult; index: number }>>()
    results.forEach((item, index) => {
      const list = map.get(item.group) ?? []
      list.push({ item, index })
      map.set(item.group, list)
    })
    return GROUP_ORDER.map((group) => ({ group, items: map.get(group) ?? [] })).filter(
      (entry) => entry.items.length > 0,
    )
  }, [results])

  const safeActiveIndex =
    results.length === 0 ? -1 : Math.min(Math.max(activeIndex, 0), results.length - 1)
  const activeItem = safeActiveIndex >= 0 ? results[safeActiveIndex] : undefined

  const openRef = useRef(open)
  const resultsContainerRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const pendingScrollRef = useRef(false)
  const isKeyboardNavRef = useRef(false)
  const suppressPointerUntilRef = useRef(0)
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    openRef.current = open
  }, [open])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setQuery('')
        setActiveIndex(0)
        pendingScrollRef.current = false
        isKeyboardNavRef.current = false
      }
      onOpenChange(nextOpen)
    },
    [onOpenChange],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        handleOpenChange(!openRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleOpenChange])

  useLayoutEffect(() => {
    if (!open) return
    const container = resultsContainerRef.current
    if (container) {
      container.scrollTop = 0
    }
    pendingScrollRef.current = false
  }, [query, open])

  useLayoutEffect(() => {
    if (!open || !pendingScrollRef.current) return
    pendingScrollRef.current = false
    const container = resultsContainerRef.current
    if (!container || !activeItem) return
    const optionEl = optionRefs.current.get(activeItem.id)
    if (!optionEl) return
    scrollSearchOptionIntoView(container, optionEl, safeActiveIndex, results.length)
  }, [open, activeItem, safeActiveIndex, results.length])

  const runItem = (item: SearchResult) => {
    if (item.action) {
      item.action()
      handleOpenChange(false)
      return
    }
    if (item.href) {
      prefetchRoute(item.href)
      navigate(item.href)
      handleOpenChange(false)
    }
  }

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target
    const isInputTarget = target instanceof HTMLInputElement

    const nextIndex = computeNextSearchIndex(
      safeActiveIndex,
      results.length,
      event.key,
      !isInputTarget,
    )

    if (nextIndex !== null) {
      event.preventDefault()
      isKeyboardNavRef.current = true
      suppressPointerUntilRef.current = Date.now() + 120
      if (nextIndex === safeActiveIndex) {
        const container = resultsContainerRef.current
        const optionEl = activeItem ? optionRefs.current.get(activeItem.id) : undefined
        if (container && optionEl) {
          scrollSearchOptionIntoView(container, optionEl, safeActiveIndex, results.length)
        }
      } else {
        pendingScrollRef.current = true
        setActiveIndex(nextIndex)
      }
      return
    }

    if (event.key === 'Enter' && activeItem) {
      const isCloseButton =
        target instanceof HTMLElement &&
        Boolean(target.closest('button')) &&
        !target.closest('#search-command-results')
      if (isCloseButton) return
      event.preventDefault()
      runItem(activeItem)
    }
  }

  const handleOptionMouseMove = (
    event: ReactMouseEvent<HTMLButtonElement>,
    index: number,
    href?: string,
  ) => {
    const prev = lastPointerRef.current
    lastPointerRef.current = { x: event.clientX, y: event.clientY }
    if (Date.now() < suppressPointerUntilRef.current) return
    if (prev && prev.x === event.clientX && prev.y === event.clientY) return
    isKeyboardNavRef.current = false
    setActiveIndex(index)
    if (href) prefetchRoute(href)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        onKeyDown={handleDialogKeyDown}
        className="flex flex-col gap-0 overflow-hidden p-0 sm:max-w-lg sm:p-0"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search MyWorkHub</DialogTitle>
          <DialogDescription>
            Jump to pages, tasks, projects, notes, clients, learning, journal, or actions
          </DialogDescription>
        </DialogHeader>
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 pr-12">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            placeholder="Search records, pages, or run an action..."
            className="h-11 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls="search-command-results"
            aria-activedescendant={activeItem ? `search-option-${activeItem.id}` : undefined}
          />
          <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>
        <div
          ref={resultsContainerRef}
          id="search-command-results"
          className="min-h-0 max-h-80 flex-initial overflow-y-auto p-1.5"
          role="listbox"
          onWheel={() => {
            isKeyboardNavRef.current = false
          }}
        >
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-body text-muted-foreground">
              No matches. Try a page, task, project, note, client, or action.
            </p>
          ) : (
            grouped.map(({ group, items }) => (
              <div key={group} className="mb-1">
                <p className="text-label px-2.5 py-1.5">{group}</p>
                {items.map(({ item, index }) => {
                  const isActive = index === safeActiveIndex
                  return (
                    <button
                      key={item.id}
                      id={`search-option-${item.id}`}
                      ref={(node) => {
                        if (node) {
                          optionRefs.current.set(item.id, node)
                        } else {
                          optionRefs.current.delete(item.id)
                        }
                      }}
                      type="button"
                      tabIndex={-1}
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={(event) => {
                        if (isKeyboardNavRef.current) return
                        lastPointerRef.current = { x: event.clientX, y: event.clientY }
                        setActiveIndex(index)
                        if (item.href) prefetchRoute(item.href)
                      }}
                      onMouseMove={(event) => {
                        handleOptionMouseMove(event, index, item.href)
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
        <div className="shrink-0 border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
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
