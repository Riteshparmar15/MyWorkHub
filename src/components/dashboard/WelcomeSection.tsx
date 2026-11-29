import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { DEMO_USER } from '@/lib/constants'
import {
  DASHBOARD_RANGE_LABELS,
  formatDashboardDate,
  getGreeting,
  type DashboardRange,
} from '@/lib/dashboard-utils'
import { loadSettings } from '@/lib/settings'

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
  const [profileName, setProfileName] = useState(() => loadSettings().profileName)

  useEffect(() => {
    const refresh = () => setProfileName(loadSettings().profileName)
    window.addEventListener('focus', refresh)
    window.addEventListener('myworkhub:settings-updated', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('myworkhub:settings-updated', refresh)
    }
  }, [])

  const firstName = (profileName || DEMO_USER.name).trim().split(' ')[0]

  return (
    <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="text-meta">{formatDashboardDate()}</p>
        <h1 className="text-page-title text-foreground sm:text-[1.5rem]">
          {getGreeting()}, {firstName}
        </h1>
        <p className="text-body text-text-secondary">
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
        <Button variant="mint" size="sm" onClick={onQuickCreateTask}>
          <Plus className="h-4 w-4" />
          New task
        </Button>
      </div>
    </section>
  )
}
