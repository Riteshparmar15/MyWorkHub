import { GoalsHabitsSummary } from '@/components/dashboard/GoalsHabitsSummary'
import { QuickNotes } from '@/components/dashboard/QuickNotes'
import { RecentActivity } from '@/components/dashboard/RecentActivity'
import { StatCard } from '@/components/dashboard/StatCard'
import { TodayFocus } from '@/components/dashboard/TodayFocus'
import { UpcomingDeadlines } from '@/components/dashboard/UpcomingDeadlines'
import { WeeklyProductivityChart } from '@/components/dashboard/WeeklyProductivityChart'
import { WelcomeSection } from '@/components/dashboard/WelcomeSection'
import {
  dashboardStats,
  goalSnapshots,
  habitSnapshots,
  quickNotes,
  recentActivity,
  todayFocus,
  upcomingDeadlines,
  weeklyProductivity,
} from '@/data/dashboard'

export function DashboardPage() {
  const completedToday = todayFocus.filter((item) => item.completed).length
  const pendingToday = todayFocus.filter((item) => !item.completed).length

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <WelcomeSection completedToday={completedToday} pendingToday={pendingToday} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
        {dashboardStats.map((stat, index) => (
          <StatCard key={stat.id} stat={stat} index={index} />
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.4fr_1fr] sm:gap-6">
        <TodayFocus items={todayFocus} />
        <UpcomingDeadlines items={upcomingDeadlines} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr] sm:gap-6">
        <WeeklyProductivityChart data={weeklyProductivity} />
        <RecentActivity items={recentActivity} />
      </section>

      <section className="grid gap-5 lg:grid-cols-2 sm:gap-6">
        <GoalsHabitsSummary goals={goalSnapshots} habits={habitSnapshots} />
        <QuickNotes notes={quickNotes} />
      </section>
    </div>
  )
}
