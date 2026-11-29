import { Bell, CheckCheck, Inbox, ListTodo, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { loadSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import { todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'

type Notice = {
  id: string
  title: string
  body: string
  href: string
  tone: 'danger' | 'warning' | 'info'
}

type NoticeState = {
  readIds: string[]
  dismissedIds: string[]
}

const NOTIF_STATE_KEY = 'myworkhub.notifications.state.v1'

function loadNoticeState(): NoticeState {
  try {
    const raw = localStorage.getItem(NOTIF_STATE_KEY)
    if (!raw) return { readIds: [], dismissedIds: [] }
    const parsed = JSON.parse(raw) as Partial<NoticeState>
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      dismissedIds: Array.isArray(parsed.dismissedIds) ? parsed.dismissedIds : [],
    }
  } catch {
    return { readIds: [], dismissedIds: [] }
  }
}

export function NotificationPanel() {
  const navigate = useNavigate()
  const { tasks, inbox } = useWorkspace()
  const today = todayISO()
  const [state, setState] = useState<NoticeState>(loadNoticeState)
  const [enabled, setEnabled] = useState(() => loadSettings().notificationsEnabled)

  useEffect(() => {
    const refresh = () => setEnabled(loadSettings().notificationsEnabled)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => window.removeEventListener('myworkhub:settings-updated', refresh)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_STATE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors
    }
  }, [state])

  const rawNotices = useMemo(() => {
    if (!enabled) return []
    const openTasks = tasks.filter(
      (task) => task.status !== 'completed' && task.status !== 'archived',
    )
    const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < today)
    const dueToday = openTasks.filter((task) => task.dueDate === today)
    const openInbox = inbox.filter((item) => !item.archived)

    const items: Notice[] = []

    if (overdue.length > 0) {
      items.push({
        id: `overdue-${overdue.length}`,
        title: `${overdue.length} overdue task${overdue.length === 1 ? '' : 's'}`,
        body: overdue[0].title + (overdue.length > 1 ? ` and ${overdue.length - 1} more` : ''),
        href: '/tasks',
        tone: 'danger',
      })
    }

    if (dueToday.length > 0) {
      items.push({
        id: `due-today-${dueToday.length}`,
        title: `${dueToday.length} due today`,
        body: dueToday[0].title + (dueToday.length > 1 ? ` and ${dueToday.length - 1} more` : ''),
        href: '/my-day',
        tone: 'warning',
      })
    }

    if (openInbox.length > 0) {
      items.push({
        id: `inbox-${openInbox.length}`,
        title: `${openInbox.length} inbox item${openInbox.length === 1 ? '' : 's'} to triage`,
        body: 'Capture stays useful when you process it.',
        href: '/inbox',
        tone: 'info',
      })
    }

    return items
  }, [enabled, tasks, inbox, today])

  const visibleNotices = useMemo(
    () => rawNotices.filter((n) => !state.dismissedIds.includes(n.id)),
    [rawNotices, state.dismissedIds],
  )
  const unreadCount = useMemo(
    () => visibleNotices.filter((n) => !state.readIds.includes(n.id)).length,
    [visibleNotices, state.readIds],
  )

  const markRead = (id: string) => {
    setState((prev) =>
      prev.readIds.includes(id) ? prev : { ...prev, readIds: [...prev.readIds, id] },
    )
  }

  const dismiss = (id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedIds: prev.dismissedIds.includes(id)
        ? prev.dismissedIds
        : [...prev.dismissedIds, id],
    }))
  }

  const markAllRead = () => {
    setState((prev) => ({
      ...prev,
      readIds: Array.from(new Set([...prev.readIds, ...visibleNotices.map((n) => n.id)])),
    }))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative text-muted-foreground hover:text-foreground"
          aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 ? (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-teal" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem] p-2">
        <DropdownMenuLabel className="flex items-center justify-between px-2 py-1.5">
          <span>Notifications</span>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-blue hover:underline"
            >
              <CheckCheck className="h-3 w-3" /> Mark all read
            </button>
          ) : (
            <span className="text-[11px] font-normal text-muted-foreground">From workspace</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {!enabled ? (
          <div className="px-3 py-6 text-center">
            <p className="text-[13px] font-medium text-foreground">Notifications paused</p>
            <p className="mt-1 text-meta">Enable them anytime in Settings.</p>
          </div>
        ) : visibleNotices.length > 0 ? (
          <ul className="space-y-1 py-1">
            {visibleNotices.map((item) => {
              const isRead = state.readIds.includes(item.id)
              return (
                <li
                  key={item.id}
                  className={cn(
                    'flex items-start gap-2 rounded-md p-2 transition-ui hover:bg-hover',
                    !isRead && 'bg-surface-secondary/70',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      markRead(item.id)
                      navigate(item.href)
                    }}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    <span className="mt-0.5 shrink-0">
                      {item.tone === 'danger' ? (
                        <ListTodo className="h-4 w-4 text-danger" />
                      ) : item.tone === 'warning' ? (
                        <ListTodo className="h-4 w-4 text-warning" />
                      ) : (
                        <Inbox className="h-4 w-4 text-info" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium text-foreground">
                          {item.title}
                        </span>
                        {!isRead ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-teal" />
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-meta leading-relaxed">{item.body}</p>
                    </div>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => dismiss(item.id)}
                    aria-label={`Dismiss ${item.title}`}
                    className="h-7 w-7 shrink-0 text-muted-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="px-3 py-8 text-center">
            <p className="text-[13px] font-medium text-foreground">You&apos;re caught up</p>
            <p className="mt-1 text-meta">No unread workspace alerts right now.</p>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
