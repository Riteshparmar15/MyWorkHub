import { PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useSidebar } from '@/hooks/useSidebar'
import { prefetchRoute } from '@/lib/lazy-pages'
import { navigation, type NavItem } from '@/lib/navigation'
import { loadSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/AuthProvider'

function initialsFromName(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function NavItemLink({
  item,
  isCollapsed,
  onNavigate,
}: {
  item: NavItem
  isCollapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  const link = (
    <NavLink
      to={item.href}
      end={item.href === '/'}
      onClick={onNavigate}
      onMouseEnter={() => prefetchRoute(item.href)}
      onFocus={() => prefetchRoute(item.href)}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] font-medium transition-ui',
          isCollapsed && 'justify-center px-0',
          isActive
            ? 'bg-nav-active font-semibold text-sidebar-accent-foreground'
            : 'text-sidebar-foreground/80 hover:bg-white/[0.06] hover:text-sidebar-accent-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <span
              className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-brand-blue"
              aria-hidden="true"
            />
          ) : null}
          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive ? 'text-brand-blue' : 'text-slate-400 group-hover:text-slate-100',
            )}
            strokeWidth={1.75}
          />
          {!isCollapsed ? <span className="truncate">{item.title}</span> : null}
        </>
      )}
    </NavLink>
  )

  if (!isCollapsed) return <li>{link}</li>

  return (
    <li>
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{item.title}</TooltipContent>
      </Tooltip>
    </li>
  )
}

type AppSidebarProps = {
  variant?: 'desktop' | 'mobile'
  onNavigate?: () => void
}

export function AppSidebar({ variant = 'desktop', onNavigate }: AppSidebarProps) {
  const navigate = useNavigate()
  const { activeWorkspace } = useAuth()
  const { collapsed, toggleCollapsed } = useSidebar()
  const isCollapsed = variant === 'desktop' && collapsed
  const [profile, setProfile] = useState(() => loadSettings())

  useEffect(() => {
    const refresh = () => setProfile(loadSettings())
    refresh()
    window.addEventListener('focus', refresh)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('myworkhub:settings-updated', refresh)
    }
  }, [])

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground',
        variant === 'desktop' && 'relative',
      )}
      aria-label="Primary navigation"
    >
      <div
        className={cn(
          'flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border px-3',
          isCollapsed && 'justify-center px-2',
        )}
      >
        <Logo collapsed={isCollapsed} variant="sidebar" />
        {variant === 'desktop' && !isCollapsed ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto text-slate-400 hover:bg-white/10 hover:text-white"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        ) : null}
        {variant === 'desktop' && isCollapsed ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute -right-3.5 top-3.5 z-10 h-7 w-7 rounded-md border border-border bg-card text-foreground shadow-card hover:bg-hover"
            onClick={toggleCollapsed}
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="space-y-4">
          {navigation.map((section) => (
            <div key={section.label}>
              {!isCollapsed ? (
                <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400/75">
                  {section.label}
                </p>
              ) : (
                <div className="mx-auto mb-1.5 h-px w-4 bg-sidebar-border" aria-hidden="true" />
              )}
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <NavItemLink
                    key={item.href}
                    item={item}
                    isCollapsed={isCollapsed}
                    onNavigate={onNavigate}
                  />
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </ScrollArea>

      <div className={cn('shrink-0 border-t border-sidebar-border p-2', isCollapsed && 'px-1.5')}>
        <button
          type="button"
          onClick={() => {
            onNavigate?.()
            navigate('/settings')
          }}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition-ui hover:bg-white/[0.06]',
            isCollapsed && 'justify-center px-0',
          )}
        >
          <Avatar className="h-7 w-7 border border-white/15">
            {activeWorkspace?.photoURL ? (
              <AvatarImage src={activeWorkspace.photoURL} alt={activeWorkspace.name} />
            ) : null}
            <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">
              {initialsFromName(activeWorkspace?.name || profile.profileName) || 'MW'}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-white">
                {activeWorkspace?.name || profile.profileName}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {activeWorkspace?.email || profile.profileRole}
              </p>
            </div>
          ) : null}
          {!isCollapsed ? (
            <Settings className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
          ) : null}
        </button>
      </div>
    </aside>
  )
}
