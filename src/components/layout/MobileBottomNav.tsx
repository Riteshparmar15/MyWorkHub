import { CheckSquare, FolderKanban, Inbox, LayoutDashboard, SunMedium } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { prefetchRoute } from '@/lib/lazy-pages'
import { cn } from '@/lib/utils'

const items = [
  { title: 'Home', href: '/', icon: LayoutDashboard, end: true },
  { title: 'My Day', href: '/my-day', icon: SunMedium },
  { title: 'Tasks', href: '/tasks', icon: CheckSquare },
  { title: 'Projects', href: '/projects', icon: FolderKanban },
  { title: 'Inbox', href: '/inbox', icon: Inbox },
] as const

export function MobileBottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-[6px] lg:hidden"
      aria-label="Primary"
    >
      <ul className="mx-auto flex h-14 max-w-lg items-stretch justify-between px-1">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <li key={item.href} className="flex-1">
              <NavLink
                to={item.href}
                end={'end' in item ? item.end : false}
                onMouseEnter={() => prefetchRoute(item.href)}
                className={({ isActive }) =>
                  cn(
                    'relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-ui',
                    isActive ? 'text-brand-blue' : 'text-muted-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <span
                        className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-brand-teal"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Icon
                      className={cn('h-4 w-4', isActive && 'text-brand-blue')}
                      strokeWidth={isActive ? 2 : 1.75}
                    />
                    <span>{item.title}</span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  )
}
