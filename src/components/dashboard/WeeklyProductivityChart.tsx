import { motion } from 'framer-motion'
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
import { Badge } from '@/components/ui/badge'
import { DASHBOARD_DEMO_LABEL } from '@/data/dashboard'
import type { WeeklyProductivityPoint } from '@/types'

type WeeklyProductivityChartProps = {
  data: WeeklyProductivityPoint[]
}

export function WeeklyProductivityChart({ data }: WeeklyProductivityChartProps) {
  const totalCompleted = data.reduce((sum, point) => sum + point.completed, 0)

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: 0.14 }}
      className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Weekly productivity</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {totalCompleted} tasks completed this week
          </p>
        </div>
        <Badge variant="outline">{DASHBOARD_DEMO_LABEL}</Badge>
      </div>

      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={28}
              tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: 'var(--muted)' }}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                boxShadow: 'var(--shadow-elevated)',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: 'var(--muted-foreground)' }}
              iconType="circle"
            />
            <Bar
              dataKey="planned"
              name="Planned"
              fill="var(--soft)"
              radius={[8, 8, 4, 4]}
              maxBarSize={28}
            />
            <Bar
              dataKey="completed"
              name="Completed"
              fill="var(--primary)"
              radius={[8, 8, 4, 4]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  )
}
