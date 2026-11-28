import { Search } from 'lucide-react'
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
  href: string
  group: string
}

export function SearchCommand({ open, onOpenChange }: SearchCommandProps) {
  const navigate = useNavigate()
  const { tasks, projects, notes, clients } = useWorkspace()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pages: SearchResult[] = navigation.flatMap((section) =>
      section.items.map((item) => ({
        id: `page-${item.href}`,
        title: item.title,
        description: item.description,
        href: item.href,
        group: 'Pages',
      })),
    )

    const actions: SearchResult[] = quickCreateActions.map((action) => ({
      id: `action-${action.id}`,
      title: action.label,
      description: action.description,
      href: action.href,
      group: 'Quick create',
    }))

    const taskResults: SearchResult[] = tasks.slice(0, 40).map((task) => ({
      id: `task-${task.id}`,
      title: task.title,
      description: `${task.status.replace('_', ' ')} · ${task.category}`,
      href: '/tasks',
      group: 'Tasks',
    }))

    const projectResults: SearchResult[] = projects.map((project) => ({
      id: `project-${project.id}`,
      title: project.name,
      description: project.description,
      href: `/projects/${project.id}`,
      group: 'Projects',
    }))

    const noteResults: SearchResult[] = notes.map((note) => ({
      id: `note-${note.id}`,
      title: note.title,
      description: note.content.slice(0, 80),
      href: '/notes',
      group: 'Notes',
    }))

    const clientResults: SearchResult[] = clients.map((client) => ({
      id: `client-${client.id}`,
      title: client.businessName,
      description: `${client.name} · ${client.status.replace('_', ' ')}`,
      href: '/business',
      group: 'Clients',
    }))

    const all = [...pages, ...actions, ...taskResults, ...projectResults, ...noteResults, ...clientResults]
    if (!q) return all.slice(0, 12)
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q),
      )
      .slice(0, 20)
  }, [query, tasks, projects, notes, clients])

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

  const go = (href: string) => {
    prefetchRoute(href)
    navigate(href)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="sr-only">
          <DialogTitle>Search MyWorkHub</DialogTitle>
          <DialogDescription>Jump to pages, tasks, projects, notes, and clients</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pages, tasks, notes, clients..."
            className="h-12 border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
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
                go(results[activeIndex].href)
              }
            }}
          />
          <kbd className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matches found.</p>
          ) : (
            results.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => {
                  setActiveIndex(index)
                  prefetchRoute(item.href)
                }}
                onClick={() => go(item.href)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                  index === activeIndex ? 'bg-muted' : 'hover:bg-muted/70',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                    <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                      {item.group}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{item.description}</p>
                </div>
              </button>
            ))
          )}
        </div>
        <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
          Tip: Ctrl/Cmd+K search · G then D/T/P/C/N/I/M · Ctrl/Cmd+N new task
        </div>
      </DialogContent>
    </Dialog>
  )
}

type SearchTriggerProps = {
  onOpen: () => void
}

export function SearchTrigger({ onOpen }: SearchTriggerProps) {
  return (
    <Button
      variant="outline"
      onClick={onOpen}
      className="h-8 w-full max-w-sm justify-start gap-2 rounded-md border-border bg-card px-2.5 text-muted-foreground shadow-none hover:bg-hover"
    >
      <Search className="h-3.5 w-3.5" />
      <span className="flex-1 truncate text-left text-[13px]">Search...</span>
      <kbd className="hidden items-center gap-1 rounded border border-border bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex">
        Ctrl K
      </kbd>
    </Button>
  )
}
