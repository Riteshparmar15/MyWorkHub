import { MotionConfig } from 'framer-motion'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { RouteFallback } from '@/components/common/RouteFallback'
import { AppLayout } from '@/components/layout/AppLayout'
import { AppToaster } from '@/components/layout/AppToaster'
import {
  AnalyticsPage,
  BusinessClientsPage,
  CalendarPage,
  DashboardPage,
  FilesPage,
  GoalsHabitsPage,
  HelpPage,
  InboxPage,
  LearningPage,
  MyDayPage,
  NotesPage,
  ProjectDetailPage,
  ProjectsPage,
  SettingsPage,
  TasksPage,
  WorkJournalPage,
} from '@/lib/lazy-pages'
import { loadSettings } from '@/lib/settings'
import { AuthProvider, useAuth } from '@/providers/AuthProvider'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { WorkspaceProvider } from '@/providers/WorkspaceProvider'

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>
}

function AuthenticatedShell() {
  const { loading, isUnlocked, activeWorkspace } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <RouteFallback />
      </div>
    )
  }

  if (!isUnlocked || !activeWorkspace) {
    return <AuthScreen />
  }

  return (
    <WorkspaceProvider key={activeWorkspace.id}>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<LazyPage><DashboardPage /></LazyPage>} />
            <Route path="my-day" element={<LazyPage><MyDayPage /></LazyPage>} />
            <Route path="inbox" element={<LazyPage><InboxPage /></LazyPage>} />
            <Route path="tasks" element={<LazyPage><TasksPage /></LazyPage>} />
            <Route path="projects" element={<LazyPage><ProjectsPage /></LazyPage>} />
            <Route path="projects/:projectId" element={<LazyPage><ProjectDetailPage /></LazyPage>} />
            <Route path="calendar" element={<LazyPage><CalendarPage /></LazyPage>} />
            <Route path="notes" element={<LazyPage><NotesPage /></LazyPage>} />
            <Route path="business" element={<LazyPage><BusinessClientsPage /></LazyPage>} />
            <Route path="learning" element={<LazyPage><LearningPage /></LazyPage>} />
            <Route path="goals" element={<LazyPage><GoalsHabitsPage /></LazyPage>} />
            <Route path="journal" element={<LazyPage><WorkJournalPage /></LazyPage>} />
            <Route path="analytics" element={<LazyPage><AnalyticsPage /></LazyPage>} />
            <Route path="files" element={<LazyPage><FilesPage /></LazyPage>} />
            <Route path="help" element={<LazyPage><HelpPage /></LazyPage>} />
            <Route path="settings" element={<LazyPage><SettingsPage /></LazyPage>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </WorkspaceProvider>
  )
}

export default function App() {
  const [reducedMotion, setReducedMotion] = useState(() => loadSettings().reducedMotion)

  useEffect(() => {
    const refresh = () => setReducedMotion(loadSettings().reducedMotion)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => window.removeEventListener('myworkhub:settings-updated', refresh)
  }, [])

  return (
    <ErrorBoundary fallbackTitle="MyWorkHub encountered an error">
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
        <ThemeProvider>
          <AuthProvider>
            <AuthenticatedShell />
            <AppToaster />
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}
