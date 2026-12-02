import { Cloud, CloudOff, Lock, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import {
  DASHBOARD_RANGE_LABELS,
  deriveDisplayName,
  formatDashboardDate,
  formatDashboardTime,
  formatLoginTime,
  getGreeting,
  type DashboardRange,
} from '@/lib/dashboard-utils'
import { loadSettings } from '@/lib/settings'
import { useAuth } from '@/providers/AuthProvider'
import { useWorkspace } from '@/providers/WorkspaceProvider'

type WelcomeSectionProps = {
  dueTodayCount: number
  openTasksCount: number
  activeProjectsCount: number
  range: DashboardRange
  onRangeChange: (range: DashboardRange) => void
  onQuickCreateTask: () => void
}

export function WelcomeSection({
  dueTodayCount,
  openTasksCount,
  activeProjectsCount,
  range,
  onRangeChange,
  onQuickCreateTask,
}: WelcomeSectionProps) {
  const { activeWorkspace, googleUser, isGuest } = useAuth()
  const { cloudSyncStatus } = useWorkspace()
  const [profileName, setProfileName] = useState(() => loadSettings().profileName)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const refresh = () => setProfileName(loadSettings().profileName)
    window.addEventListener('focus', refresh)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('myworkhub:settings-updated', refresh)
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const userEmail = isGuest ? '' : googleUser?.email || activeWorkspace?.email || ''
  const resolvedName = isGuest
    ? 'Guest'
    : deriveDisplayName(
        googleUser?.displayName || activeWorkspace?.name || profileName,
        userEmail,
      )
  const firstName = resolvedName.split(' ')[0] || resolvedName
  const signedInAt = formatLoginTime(activeWorkspace?.lastUnlockedAt)

  return (
    <section className="flex flex-col gap-3 rounded-[18px] border border-border/90 bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[12px] font-medium text-text-secondary">
            {formatDashboardDate(now)} · {formatDashboardTime(now)}
          </p>
          <span
            className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-secondary/75 px-2 py-0.5 text-[11px] font-medium text-text-secondary"
            title="Encrypted locally with AES-256-GCM"
          >
            <Lock className="h-2.5 w-2.5 text-success" aria-hidden="true" />
            {isGuest ? 'Temporary Guest Visit · Local AES-256-GCM' : 'Local-first · AES-256-GCM'}
          </span>
          {cloudSyncStatus === 'synced' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-medium text-success">
              <Cloud className="h-3 w-3" aria-hidden="true" />
              Cloud synced
            </span>
          ) : cloudSyncStatus === 'error' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
              <CloudOff className="h-3 w-3" aria-hidden="true" />
              Offline cache
            </span>
          ) : null}
        </div>
        <h1 className="text-page-title text-foreground sm:text-[1.5rem]">
          {getGreeting(now)}, {firstName}
        </h1>
        <p className="text-[13px] text-text-secondary">
          {userEmail ? (
            <>
              <span className="font-medium text-foreground">{userEmail}</span>
              {signedInAt ? ` · Signed in at ${signedInAt}` : ''}
              {' · '}
            </>
          ) : null}
          {dueTodayCount} due today · {openTasksCount} open tasks · {activeProjectsCount} active{' '}
          {activeProjectsCount === 1 ? 'project' : 'projects'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={range}
          onChange={(event) => onRangeChange(event.target.value as DashboardRange)}
          aria-label="Filter dashboard date range"
          className="h-9 w-auto min-w-[140px]"
        >
          {(Object.keys(DASHBOARD_RANGE_LABELS) as DashboardRange[]).map((key) => (
            <option key={key} value={key}>
              {DASHBOARD_RANGE_LABELS[key]}
            </option>
          ))}
        </Select>
        <Button asChild variant="outline" size="sm">
          <Link to="/my-day">My Day</Link>
        </Button>
        <Button variant="default" size="sm" onClick={onQuickCreateTask}>
          <Plus className="h-4 w-4" />
          New task
        </Button>
      </div>
    </section>
  )
}
