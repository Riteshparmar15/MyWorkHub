import { BarChart3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  buildRealAnalytics,
  resolveAnalyticsRange,
  type AnalyticsRangePreset,
} from '@/lib/analytics'
import { addDays, localTodayKey, parseDateKey, toDateKey } from '@/lib/calendar-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'

const tooltipStyle = {
  borderRadius: 8,
  border: '1px solid var(--border)',
  background: 'var(--card)',
  color: 'var(--foreground)',
  fontSize: 12,
}

export function AnalyticsPage() {
  const { tasks, projects, clients, courses, habits, studySessions } = useWorkspace()

  const [preset, setPreset] = useState<AnalyticsRangePreset>('30d')
  const [customStart, setCustomStart] = useState(() =>
    toDateKey(addDays(parseDateKey(localTodayKey()), -13)),
  )
  const [customEnd, setCustomEnd] = useState(localTodayKey)

  const range = useMemo(
    () => resolveAnalyticsRange(preset, customStart, customEnd),
    [preset, customStart, customEnd],
  )

  const data = useMemo(
    () =>
      buildRealAnalytics(
        { tasks, projects, clients, courses, habits, studySessions },
        range,
      ),
    [tasks, projects, clients, courses, habits, studySessions, range],
  )

  const hasTaskActivity =
    data.tasks.createdCount > 0 || data.tasks.completedCount > 0

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      <PageHeader
        title="Analytics"
        description="Metrics and trends calculated directly from your stored workspace records."
        badge={`${range.startDate} → ${range.endDate}`}
        actions={
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <div className="flex max-w-full overflow-x-auto rounded-md border border-border bg-card p-0.5">
              {(
                [
                  ['7d', '7 days'],
                  ['30d', '30 days'],
                  ['90d', '90 days'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={preset === id ? 'soft' : 'ghost'}
                  onClick={() => setPreset(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            {preset === 'custom' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <Input
                  type="date"
                  value={customStart}
                  onChange={(e) => e.target.value && setCustomStart(e.target.value)}
                  aria-label="Custom start date"
                  className="h-9 w-full text-xs sm:w-[136px]"
                />
                <span className="text-meta">to</span>
                <Input
                  type="date"
                  value={customEnd}
                  onChange={(e) => e.target.value && setCustomEnd(e.target.value)}
                  aria-label="Custom end date"
                  className="h-9 w-full text-xs sm:w-[136px]"
                />
              </div>
            ) : null}
          </div>
        }
      />

      {/* Section 1: Tasks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-section-title text-foreground">Tasks</h2>
          <Badge variant="outline">
            {data.tasks.createdCount} created · {data.tasks.completedCount} completed ·{' '}
            {data.tasks.overdueCount} overdue
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-4 shadow-card">
            <p className="text-meta">Created in range</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data.tasks.createdCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-card">
            <p className="text-meta">Completed in range</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">
              {data.tasks.completedCount}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 shadow-card">
            <p className="text-meta">Currently overdue</p>
            <p className="mt-1 text-2xl font-semibold text-danger">
              {data.tasks.overdueCount}
            </p>
          </div>
        </div>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <h3 className="text-card-title text-foreground">Task completion trend</h3>
          <p className="mt-0.5 text-meta">
            Actual created vs. completed tasks grouped by{' '}
            {preset === '90d' || preset === 'custom' ? 'week/day' : 'day'}
          </p>
          {!hasTaskActivity ? (
            <EmptyState
              icon={BarChart3}
              title="Not enough task data"
              description="Create or complete tasks in this date range to view the trend."
              className="mt-4 py-8"
            />
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.tasks.trend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={28}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="created"
                    name="Created"
                    fill="var(--brand-blue)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="var(--brand-teal)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </section>

      {/* Section 2: Projects & Section 3: Learning */}
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-section-title text-foreground">Projects</h2>
              <p className="text-meta">
                {data.projects.activeCount} active · {data.projects.completedCount} completed
              </p>
            </div>
          </div>

          {data.projects.progressList.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No active projects"
              description="Add a project and link tasks to see task-derived progress."
              className="py-8"
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.projects.progressList} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="progress"
                    name="Task progress %"
                    fill="var(--brand-teal)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="mb-3">
            <h2 className="text-section-title text-foreground">Learning</h2>
            <p className="text-meta">Computed from tracked courses and logged study sessions</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-border bg-surface-secondary/70 p-3">
              <p className="text-meta">Completed lessons</p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {data.learning.completedLessons}
              </p>
              <p className="text-[11px] text-text-muted">
                {data.learning.completedCourses} courses finished
              </p>
            </div>
            <div className="rounded-md border border-border bg-surface-secondary/70 p-3">
              <p className="text-meta">Study sessions</p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {data.learning.sessionsCount}
              </p>
              <p className="text-[11px] text-text-muted">In selected range</p>
            </div>
            <div className="rounded-md border border-border bg-surface-secondary/70 p-3">
              <p className="text-meta">Study duration</p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {data.learning.studyMinutes > 0
                  ? `${Math.floor(data.learning.studyMinutes / 60)}h ${data.learning.studyMinutes % 60}m`
                  : '0m'}
              </p>
              <p className="text-[11px] text-text-muted">From logged sessions</p>
            </div>
          </div>
          {data.learning.sessionsCount === 0 && data.learning.completedLessons === 0 ? (
            <p className="mt-4 rounded-md border border-dashed border-border px-3 py-6 text-center text-meta">
              More data needed: log study sessions or complete course lessons in Learning to populate trends.
            </p>
          ) : null}
        </article>
      </section>

      {/* Section 4: Habits & Section 5: Business */}
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-section-title text-foreground">Habits</h2>
              <p className="text-meta">
                {data.habits.completionRate}% completion rate in selected range
              </p>
            </div>
          </div>
          {habits.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No habits tracked"
              description="Add daily habits in Goals & Habits to view consistency."
              className="py-8"
            />
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.habits.weeklyConsistency}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      width={24}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="completed"
                      name="Habits completed"
                      fill="var(--brand-teal)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 divide-y divide-border text-[13px]">
                {data.habits.history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-2">
                    <span className="truncate font-medium text-foreground">{h.title}</span>
                    <span className="text-meta">
                      {h.completionsInRange} in range · {h.streak}d streak
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-section-title text-foreground">Business &amp; clients</h2>
              <p className="text-meta">
                {data.business.followUpsInRange} follow-ups in range · {data.business.wonLeads}{' '}
                won/active · {data.business.lostLeads} lost
              </p>
            </div>
          </div>
          {data.business.totalClients === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No client records"
              description="Add leads or clients in Business & Clients to view pipeline analytics."
              className="py-8"
            />
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.business.pipeline}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="name"
                      hide
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      width={24}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="count"
                      name="Clients"
                      fill="var(--brand-blue)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-1 text-meta">
                {data.business.pipeline.map((stage) => (
                  <li key={stage.name} className="flex justify-between">
                    <span>{stage.name}</span>
                    <span className="font-medium text-foreground">{stage.count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </section>
    </div>
  )
}
