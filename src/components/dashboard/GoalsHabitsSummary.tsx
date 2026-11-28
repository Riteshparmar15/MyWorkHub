import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { GoalSnapshot, HabitSnapshot } from '@/types'

type GoalsHabitsSummaryProps = {
  goals: GoalSnapshot[]
  habits: HabitSnapshot[]
}

export function GoalsHabitsSummary({ goals, habits }: GoalsHabitsSummaryProps) {
  const habitsDone = habits.filter((habit) => habit.completedToday).length
  const habitRate = Math.round((habitsDone / Math.max(habits.length, 1)) * 100)

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.16 }}
      className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium text-foreground">Goals & habits</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Momentum snapshot for today</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/goals">Open</Link>
        </Button>
      </div>

      <div className="mb-5 flex items-center gap-4 rounded-xl border border-border bg-background/60 p-3.5">
        <ProgressRing value={habitRate} size={72} label="habits" />
        <div>
          <p className="text-sm font-medium text-foreground">
            {habitsDone} of {habits.length} habits done today
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Keep the streak honest — consistency beats intensity.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {goals.map((goal) => (
          <div key={goal.id} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground">{goal.title}</p>
              <span className="text-xs text-muted-foreground">{goal.targetLabel}</span>
            </div>
            <ProgressBar value={goal.progress} showLabel />
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {habits.map((habit) => (
          <div
            key={habit.id}
            className={cn(
              'rounded-xl border px-3 py-2.5',
              habit.completedToday
                ? 'border-brand-blue/25 bg-soft'
                : 'border-border bg-background/60',
            )}
          >
            <p className="truncate text-sm font-medium text-foreground">{habit.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {habit.streak} day streak · {habit.completedToday ? 'Done' : 'Pending'}
            </p>
          </div>
        ))}
      </div>
    </motion.section>
  )
}
