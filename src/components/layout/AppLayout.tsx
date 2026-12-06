import { motion } from 'framer-motion'
import { AlertTriangle, Info, LogIn, LogOut, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { SidebarContext } from '@/hooks/useSidebar'
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from '@/lib/constants'
import { formatGoogleAuthError } from '@/lib/firebase'
import { prefetchRoute } from '@/lib/lazy-pages'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/AuthProvider'
import { useWorkspace } from '@/providers/WorkspaceProvider'

export function AppLayout() {
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const { isGuest, firebaseConfigured, enterGuestMode, exitGuestMode, signInWithGoogle } = useAuth()
  const { corruptedRecordCount, loadError } = useWorkspace()
  const [googleSigningIn, setGoogleSigningIn] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('myworkhub.sidebar.collapsed') === 'true'
    } catch {
      return false
    }
  })
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (isDesktop) setMobileOpen(false)
  }, [isDesktop])

  useEffect(() => {
    try {
      localStorage.setItem('myworkhub.sidebar.collapsed', String(collapsed))
    } catch {
      // Ignore storage errors
    }
  }, [collapsed])

  useEffect(() => {
    const warm = () => {
      ;['/', '/my-day', '/tasks', '/projects', '/inbox', '/notes', '/calendar'].forEach(
        (href) => prefetchRoute(href),
      )
    }
    const ric = window.requestIdleCallback?.bind(window)
    if (ric) {
      const id = ric(warm, { timeout: 2500 })
      return () => window.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(warm, 800)
    return () => window.clearTimeout(timer)
  }, [])

  const sidebarValue = useMemo(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed: () => setCollapsed((value) => !value),
      mobileOpen,
      setMobileOpen,
    }),
    [collapsed, mobileOpen],
  )

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH

  return (
    <SidebarContext.Provider value={sidebarValue}>
      <TooltipProvider delayDuration={150}>
        <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-primary-foreground focus:shadow-elevated"
          >
            Skip to main content
          </a>
          <div
            className={cn(
              'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:block',
              'transition-[width] duration-[180ms] ease-out',
            )}
            style={{ width: sidebarWidth }}
          >
            <AppSidebar />
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetContent side="left" className="w-[240px] p-0 [&>button]:hidden">
              {mobileOpen ? (
                <AppSidebar variant="mobile" onNavigate={() => setMobileOpen(false)} />
              ) : null}
            </SheetContent>
          </Sheet>

          <div
            className="min-h-screen min-w-0 transition-[padding] duration-[180ms] ease-out"
            style={{ paddingLeft: isDesktop ? sidebarWidth : 0 }}
          >
            <AppHeader />
            <main
              id="main-content"
              className="mx-auto w-full max-w-[1440px] px-3.5 py-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-5 sm:pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-7 lg:py-6 lg:pb-8"
            >
              {isGuest ? (
                <div
                  role="status"
                  className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-2.5 text-xs text-foreground"
                >
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                    <p className="leading-snug">
                      <strong className="font-semibold">Temporary Guest Mode:</strong> You are visiting MyWorkHub as a guest user. This session is temporary for previewing the site and resets on refresh or when you start a new visit.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {firebaseConfigured ? (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        disabled={googleSigningIn}
                        onClick={() => {
                          setGoogleSigningIn(true)
                          void signInWithGoogle(false)
                            .then(() => {
                              toast.success('Signed in with Google')
                            })
                            .catch((err) => {
                              toast.error(formatGoogleAuthError(err))
                            })
                            .finally(() => {
                              setGoogleSigningIn(false)
                            })
                        }}
                        className="h-7 rounded-lg text-[11px]"
                      >
                        <LogIn className="h-3 w-3" />
                        {googleSigningIn ? 'Signing in...' : 'Sign in with Google'}
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void enterGuestMode()}
                      className="h-7 rounded-lg text-[11px]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Reset
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={exitGuestMode}
                      className="h-7 rounded-lg text-[11px]"
                    >
                      <LogOut className="h-3 w-3" />
                      Exit guest
                    </Button>
                  </div>
                </div>
              ) : null}
              {(loadError || corruptedRecordCount > 0) && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <p>
                    {loadError
                      ? `Workspace load warning: ${loadError}`
                      : `${corruptedRecordCount} corrupted local ${corruptedRecordCount === 1 ? 'record was' : 'records were'} safely skipped. You can restore from an encrypted backup or snapshot in Settings.`}
                  </p>
                </div>
              )}
              <ErrorBoundary key={location.pathname} fallbackTitle="Unable to render this page">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Outlet />
                </motion.div>
              </ErrorBoundary>
            </main>
            <MobileBottomNav />
          </div>
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  )
}
