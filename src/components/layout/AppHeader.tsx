import { BarChart3, ChevronRight, Database, Lock, LogIn, LogOut, Menu, RefreshCw, Search, User, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { NotificationPanel } from '@/components/layout/NotificationPanel'
import { QuickCreateMenu } from '@/components/layout/QuickCreateMenu'
import { SearchCommand, SearchTrigger } from '@/components/layout/SearchCommand'
import { ShortcutsHelp } from '@/components/layout/ShortcutsHelp'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useSidebar } from '@/hooks/useSidebar'
import { formatGoogleAuthError } from '@/lib/firebase'
import { getPageMeta } from '@/lib/navigation'
import { loadSettings } from '@/lib/settings'
import { useAuth } from '@/providers/AuthProvider'

function initialsFromName(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function breadcrumbFor(pathname: string) {
  if (pathname.startsWith('/projects/') && pathname !== '/projects') {
    return [
      { label: 'Projects', href: '/projects' },
      { label: 'Details', href: pathname },
    ]
  }
  return null
}

export function AppHeader() {
  const location = useLocation()
  const navigate = useNavigate()
  const { activeWorkspace, workspaces, isGuest, firebaseConfigured, enterGuestMode, exitGuestMode, lockWorkspace, signInWithGoogle, signOutGoogle, switchWorkspace } = useAuth()
  const page = getPageMeta(location.pathname)
  const crumbs = breadcrumbFor(location.pathname)
  const { setMobileOpen } = useSidebar()
  const [searchOpen, setSearchOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [profile, setProfile] = useState(() => loadSettings())

  useEffect(() => {
    const refresh = () => setProfile(loadSettings())
    window.addEventListener('focus', refresh)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('myworkhub:settings-updated', refresh)
    }
  }, [location.pathname])

  useKeyboardShortcuts({
    onQuickCreateTask: () => navigate('/tasks?create=1'),
    onOpenShortcuts: () => setShortcutsOpen(true),
  })

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-[6px]">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-5 lg:px-6">
          <Button
            variant="ghost"
            size="icon-sm"
            className="lg:hidden text-muted-foreground"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="min-w-0 flex-1">
            {crumbs ? (
              <nav className="flex min-w-0 items-center gap-1 text-[13px]" aria-label="Breadcrumb">
                <Link
                  to={crumbs[0].href}
                  className="truncate text-muted-foreground transition-ui hover:text-foreground"
                >
                  {crumbs[0].label}
                </Link>
                <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                <h1 className="truncate font-medium text-foreground">{crumbs[1].label}</h1>
              </nav>
            ) : (
              <div className="min-w-0">
                <h1 className="truncate text-[15px] font-medium tracking-tight text-foreground">
                  {page.title}
                </h1>
                <p className="hidden truncate text-[11px] text-muted-foreground xl:block">
                  {page.description}
                </p>
              </div>
            )}
          </div>

          <div className="hidden min-w-0 flex-[1.1] justify-center md:flex">
            <SearchTrigger onOpen={() => setSearchOpen(true)} />
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground md:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </Button>
            <QuickCreateMenu />
            <NotificationPanel />
            <ThemeToggle />
            {isGuest ? (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={() => void enterGuestMode()}
                aria-label="Reset temporary guest visit"
                title="Reset temporary guest visit"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={lockWorkspace}
                aria-label="Lock workspace"
                title="Lock workspace"
              >
                <Lock className="h-4 w-4" />
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="rounded-full"
                  aria-label="User menu"
                >
                  <Avatar className="h-7 w-7">
                    {activeWorkspace?.photoURL ? (
                      <AvatarImage src={activeWorkspace.photoURL} alt={activeWorkspace.name} />
                    ) : null}
                    <AvatarFallback className="text-[10px] font-medium">
                      {initialsFromName(activeWorkspace?.name || profile.profileName) || 'MW'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[13px]">{activeWorkspace?.name || profile.profileName}</span>
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {activeWorkspace?.email || profile.profileEmail}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <User className="text-muted-foreground" />
                  Profile &amp; preferences
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Database className="text-muted-foreground" />
                  Data &amp; backup
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/analytics')}>
                  <BarChart3 className="text-muted-foreground" />
                  Analytics
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {isGuest ? (
                  <>
                    {firebaseConfigured ? (
                      <DropdownMenuItem
                        onClick={() => {
                          void signInWithGoogle(false)
                            .then(() => toast.success('Signed in with Google'))
                            .catch((err) => toast.error(formatGoogleAuthError(err)))
                        }}
                      >
                        <LogIn className="text-muted-foreground" />
                        Sign in with Google
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem onClick={() => void enterGuestMode()}>
                      <RefreshCw className="text-muted-foreground" />
                      Reset guest visit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={exitGuestMode}>
                      <LogOut className="text-muted-foreground" />
                      Exit guest mode
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    {workspaces.length > 1 ? (
                      <DropdownMenuItem onClick={() => switchWorkspace()}>
                        <Users className="text-muted-foreground" />
                        Switch workspace
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem onClick={lockWorkspace}>
                      <Lock className="text-muted-foreground" />
                      Lock workspace
                    </DropdownMenuItem>
                  </>
                )}
                {activeWorkspace?.authProvider === 'google' ? (
                  <DropdownMenuItem onClick={() => void signOutGoogle()}>
                    <LogOut className="text-muted-foreground" />
                    Sign out of Google
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
      <ShortcutsHelp open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  )
}
