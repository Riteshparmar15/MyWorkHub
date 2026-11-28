import { useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { SidebarContext } from '@/hooks/useSidebar'
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from '@/lib/constants'
import { prefetchRoute } from '@/lib/lazy-pages'
import { cn } from '@/lib/utils'

export function AppLayout() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (isDesktop) setMobileOpen(false)
  }, [isDesktop])

  useEffect(() => {
    const stored = localStorage.getItem('myworkhub.sidebar.collapsed')
    if (stored === 'true') setCollapsed(true)
  }, [])

  useEffect(() => {
    localStorage.setItem('myworkhub.sidebar.collapsed', String(collapsed))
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
        <div className="min-h-screen bg-background text-foreground">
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
            className="min-h-screen transition-[padding] duration-[180ms] ease-out"
            style={{ paddingLeft: isDesktop ? sidebarWidth : 0 }}
          >
            <AppHeader />
            <main
              id="main-content"
              className="mx-auto w-full max-w-[1600px] px-3 py-4 pb-20 sm:px-4 sm:py-5 lg:px-6 lg:py-5 lg:pb-5"
            >
              <Outlet />
            </main>
            <MobileBottomNav />
          </div>
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  )
}
