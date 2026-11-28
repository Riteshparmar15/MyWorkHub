import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const demoNotifications = [
  {
    id: '1',
    title: 'Client follow-up due',
    body: 'Nova Labs proposal review is scheduled for today.',
    time: '15m ago',
  },
  {
    id: '2',
    title: 'Habit streak reminder',
    body: 'Keep your Deep Work streak alive — 1 session left.',
    time: '1h ago',
  },
  {
    id: '3',
    title: 'Project deadline approaching',
    body: 'Website redesign milestone lands tomorrow.',
    time: '3h ago',
  },
]

export function NotificationPanel() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="relative text-muted-foreground" aria-label="Notifications">
          <Bell />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[22rem]">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          <span className="text-[11px] font-normal text-muted-foreground">Demo data</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {demoNotifications.map((item) => (
          <DropdownMenuItem key={item.id} className="flex flex-col items-start gap-1 py-3">
            <div className="flex w-full items-center justify-between gap-3">
              <span className="font-medium text-foreground">{item.title}</span>
              <span className="text-[11px] text-muted-foreground">{item.time}</span>
            </div>
            <span className="text-xs leading-relaxed text-muted-foreground">{item.body}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
