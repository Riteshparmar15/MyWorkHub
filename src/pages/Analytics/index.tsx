import { motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { buildAnalytics } from '@/lib/analytics'
import { useWorkspace } from '@/providers/WorkspaceProvider'

const pieColors = ['#7656E8', '#A78BFA', '#A7F3D0', '#FBBF24', '#60A5FA', '#F472B6', '#94A3B8']

export function AnalyticsPage() {
  const { tasks, projects, clients, courses, goals, habits, journalEntries } = useWorkspace()
  const analytics = buildAnalytics({
    tasks,
    projects,
    clients,
    courses,
    goals,
    habits,
    journalEntries,
  })

  const stats = [
    { label: 'Tasks completed', value: analytics.totals.tasksCompleted },
    { label: 'Tasks pending', value: analytics.totals.tasksPending },
    { label: 'Active projects', value: analytics.totals.activeProjects },
    { label: 'Goal completion', value: `${analytics.totals.goalCompletion}%` },
    { label: 'Habit consistency', value: `${analytics.totals.habitConsistency}%` },
    { label: 'Learning progress', value: `${analytics.totals.learningProgress}%` },
    {
      label: 'Time logged',
      value: `${Math.round(analytics.totals.timeSpentMinutes / 60)}h`,
    },
    { label: 'Clients tracked', value: analytics.totals.clientsTotal },
  ]

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Analytics"
        description="Productivity insights computed from your current workspace records."
        badge="Derived from workspace"
        actions={
          <Badge variant="outline">Not synced across devices</Badge>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03, duration: 0.2 }}
            className="rounded-lg border border-border bg-card p-4 shadow-card"
          >
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
              {stat.value}
            </p>
          </motion.div>
        ))}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <motion.article
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="rounded-lg border border-border bg-card p-5 shadow-card"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-medium text-foreground">Weekly productivity</h2>
              <p className="text-sm text-muted-foreground">
                Pattern view based on current task totals
              </p>
            </div>
            <Badge variant="mint">Workspace-derived</Badge>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weekly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={28} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                  }}
                />
                <Legend />
                <Bar dataKey="completed" name="Completed" fill="var(--brand-teal)" radius={[8, 8, 4, 4]} />
                <Bar dataKey="pending" name="Pending" fill="var(--brand-blue)" radius={[8, 8, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05 }}
          className="rounded-lg border border-border bg-card p-5 shadow-card"
        >
          <div className="mb-4">
            <h2 className="text-[15px] font-medium text-foreground">Monthly productivity</h2>
            <p className="text-sm text-muted-foreground">Completions and focus hours by week band</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={28} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                  }}
                />
                <Legend />
                <Bar dataKey="completed" name="Completed" fill="#9B83FF" radius={[8, 8, 4, 4]} />
                <Bar dataKey="focusHours" name="Focus hours" fill="#A7F3D0" radius={[8, 8, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.article>
      </section>

      <section className="grid gap-5 lg:grid-cols-3">
        <article className="rounded-lg border border-border bg-card p-5 shadow-card lg:col-span-1">
          <h2 className="text-[15px] font-medium text-foreground">Category-wise productivity</h2>
          <p className="mt-1 text-sm text-muted-foreground">Completed tasks by category</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.categoryProductivity.length ? analytics.categoryProductivity : [{ name: 'No data', value: 1 }]}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {(analytics.categoryProductivity.length
                    ? analytics.categoryProductivity
                    : [{ name: 'No data', value: 1 }]
                  ).map((entry, index) => (
                    <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card lg:col-span-1">
          <h2 className="text-[15px] font-medium text-foreground">Project completion</h2>
          <p className="mt-1 text-sm text-muted-foreground">Progress percentage by project</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.projectCompletion} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border)" />
                <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={90} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                  }}
                />
                <Bar dataKey="progress" name="Progress %" fill="var(--brand-teal)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card lg:col-span-1">
          <h2 className="text-[15px] font-medium text-foreground">Client pipeline</h2>
          <p className="mt-1 text-sm text-muted-foreground">Leads and clients by status</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.pipeline}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" hide />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--card)',
                    color: 'var(--foreground)',
                  }}
                />
                <Bar dataKey="value" name="Count" fill="#A78BFA" radius={[8, 8, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1">
            {analytics.pipeline.map((item) => (
              <li key={item.name} className="flex justify-between text-xs text-muted-foreground">
                <span>{item.name}</span>
                <span>{item.value}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  )
}
