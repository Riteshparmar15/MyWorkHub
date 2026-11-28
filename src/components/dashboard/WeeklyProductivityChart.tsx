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
      className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium text-foreground">Weekly productivity</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {totalCompleted} tasks completed this week
          </p>
        </div>
        <Badge variant="outline">{DASHBOARD_DEMO_LABEL}</Badge>
      </div>

      <div className="h-56 w-full sm:h-64">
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
              cursor={{ fill: 'var(--hover)' }}
              contentStyle={{
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--card)',
                color: 'var(--foreground)',
                boxShadow: 'var(--shadow-elevated)',
                fontSize: 12,
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }}
              iconType="circle"
            />
            <Bar
              dataKey="planned"
              name="Planned"
              fill="var(--brand-blue)"
              fillOpacity={0.28}
              radius={[6, 6, 2, 2]}
              maxBarSize={24}
            />
            <Bar
              dataKey="completed"
              name="Completed"
              fill="var(--brand-teal)"
              radius={[6, 6, 2, 2]}
              maxBarSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  )
}
