import { Bell, Inbox, ListTodo } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'

type Notice = {
  id: string
  title: string
  body: string
  href: string
  tone: 'danger' | 'warning' | 'info'
}

export function NotificationPanel() {
  const navigate = useNavigate()
  const { tasks, inbox } = useWorkspace()
  const today = todayISO()

  const notices = useMemo(() => {
    const openTasks = tasks.filter(
      (task) => task.status !== 'completed' && task.status !== 'archived',
    )
    const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < today)
    const dueToday = openTasks.filter((task) => task.dueDate === today)
    const openInbox = inbox.filter((item) => !item.archived)

    const items: Notice[] = []

    if (overdue.length > 0) {
      items.push({
        id: 'overdue',
        title: `${overdue.length} overdue task${overdue.length === 1 ? '' : 's'}`,
        body: overdue[0].title + (overdue.length > 1 ? ` and ${overdue.length - 1} more` : ''),
        href: '/tasks',
        tone: 'danger',
      })
    }

    if (dueToday.length > 0) {
      items.push({
        id: 'due-today',
        title: `${dueToday.length} due today`,
        body: dueToday[0].title + (dueToday.length > 1 ? ` and ${dueToday.length - 1} more` : ''),
        href: '/my-day',
        tone: 'warning',
      })
    }

    if (openInbox.length > 0) {
      items.push({
        id: 'inbox',
        title: `${openInbox.length} inbox item${openInbox.length === 1 ? '' : 's'} to triage`,
        body: 'Capture stays useful when you process it.',
        href: '/inbox',
        tone: 'info',
      })
    }

    return items.slice(0, 6)
  }, [tasks, inbox, today])

  const hasNotices = notices.length > 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative text-muted-foreground"
          aria-label={hasNotices ? `${notices.length} notifications` : 'Notifications'}
        >
          <Bell />
          {hasNotices ? (
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-brand-teal" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem]">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          <span className="text-[11px] font-normal text-muted-foreground">From your workspace</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {hasNotices ? (
          notices.map((item) => (
            <DropdownMenuItem
              key={item.id}
              className="flex flex-col items-start gap-1 py-2.5"
              onClick={() => navigate(item.href)}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <span className="font-medium text-foreground">{item.title}</span>
                {item.tone === 'danger' ? (
                  <ListTodo className="h-3.5 w-3.5 text-danger" />
                ) : item.tone === 'warning' ? (
                  <ListTodo className="h-3.5 w-3.5 text-warning" />
                ) : (
                  <Inbox className="h-3.5 w-3.5 text-info" />
                )}
              </div>
              <span className="text-xs leading-relaxed text-muted-foreground">{item.body}</span>
            </DropdownMenuItem>
          ))
        ) : (
          <div className="px-3 py-8 text-center">
            <p className="text-[13px] font-medium text-foreground">You&apos;re caught up</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              No overdue tasks or open inbox items right now.
            </p>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
