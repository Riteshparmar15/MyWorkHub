import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DEMO_USER } from '@/lib/constants'
import {
  DASHBOARD_DEMO_LABEL,
  formatDashboardDate,
  getGreeting,
} from '@/data/dashboard'
import { loadSettings } from '@/lib/settings'

type WelcomeSectionProps = {
  completedToday: number
  pendingToday: number
}

export function WelcomeSection({ completedToday, pendingToday }: WelcomeSectionProps) {
  const settings = loadSettings()
  const firstName = (settings.profileName || DEMO_USER.name).split(' ')[0]

  return (
    <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[12px] text-muted-foreground">{formatDashboardDate()}</p>
          <Badge variant="secondary">{DASHBOARD_DEMO_LABEL}</Badge>
        </div>
        <h1 className="text-[22px] font-medium tracking-tight text-foreground sm:text-[24px]">
          {getGreeting()}, {firstName}
        </h1>
        <p className="text-[13px] text-muted-foreground">
          {completedToday} done · {pendingToday} still open today
        </p>
      </div>
      <Button asChild size="sm" className="w-fit shrink-0 bg-brand-teal text-white hover:bg-brand-teal hover:opacity-90">
        <Link to="/tasks?create=1">
          <Plus className="h-3.5 w-3.5" />
          Add task
        </Link>
      </Button>
    </section>
  )
}
