import { Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { RouteFallback } from '@/components/common/RouteFallback'
import { AppLayout } from '@/components/layout/AppLayout'
import {
  AnalyticsPage,
  BusinessClientsPage,
  CalendarPage,
  DashboardPage,
  GoalsHabitsPage,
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
import { ThemeProvider } from '@/providers/ThemeProvider'
import { WorkspaceProvider } from '@/providers/WorkspaceProvider'

function LazyPage({ children }: { children: ReactNode }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>
}

export default function App() {
  return (
    <ThemeProvider>
      <WorkspaceProvider>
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
              <Route path="settings" element={<LazyPage><SettingsPage /></LazyPage>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: 'border-border bg-card text-foreground shadow-elevated',
          }}
        />
      </WorkspaceProvider>
    </ThemeProvider>
  )
}
