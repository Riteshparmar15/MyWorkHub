import { Check, Flame, Plus, Target } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatShortDate, todayISO } from '@/lib/workspace-utils'
import type { Goal, Habit } from '@/types'

type WeeklyGoalsTileProps = {
  goals: Goal[]
  habits: Habit[]
  index?: number
  className?: string
  onToggleHabit: (habitId: string) => void
  onBumpGoalProgress?: (goalId: string, nextProgress: number) => void
}

export function WeeklyGoalsTile({
  goals,
  habits,
  index = 5,
  className,
  onToggleHabit,
  onBumpGoalProgress,
}: WeeklyGoalsTileProps) {
  const today = todayISO()

  const topGoals = useMemo(() => {
    const active = goals.filter((g) => g.status === 'active')
    const weekly = active.filter((g) => g.horizon === 'weekly')
    return (weekly.length > 0 ? weekly : active).slice(0, 3)
  }, [goals])

  const topHabits = useMemo(() => habits.slice(0, 3), [habits])
  const bestStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.streak), 0),
    [habits],
  )

  return (
    <BentoCard index={index} ariaLabel="Weekly goals and streaks" className={className}>
      <BentoCardHeader
        title="Weekly Goals"
        subtitle="1–3 calm outcomes for this week"
        icon={<Target className="h-4 w-4" />}
        badge={
          bestStreak > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-teal/12 px-2 py-0.5 text-[11px] font-medium text-success">
              <Flame className="h-3 w-3" />
              {bestStreak}d
            </span>
          ) : null
        }
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/goals">Manage</Link>
          </Button>
        }
      />

      {topGoals.length === 0 && topHabits.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Set your weekly focus"
          description="Define 1 to 3 meaningful goals and track daily habit streaks."
          className="py-6"
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/goals?create=1">
                <Plus className="h-3.5 w-3.5" />
                Add goal
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3.5">
          {topGoals.length > 0 ? (
            <ul className="space-y-2.5">
              {topGoals.map((goal) => (
                <li
                  key={goal.id}
                  className="rounded-xl border border-border/75 bg-surface-secondary/50 p-3"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{goal.title}</p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {goal.deadline ? (
                        <span className="text-[10px] text-text-muted">
                          {formatShortDate(goal.deadline)}
                        </span>
                      ) : null}
                      {onBumpGoalProgress && goal.progress < 100 ? (
                        <button
                          type="button"
                          onClick={() =>
                            onBumpGoalProgress(goal.id, Math.min(100, goal.progress + 10))
                          }
                          className="rounded-md bg-soft px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                          aria-label={`Increase progress for ${goal.title}`}
                        >
                          +10%
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <ProgressBar value={goal.progress} showLabel />
                </li>
              ))}
            </ul>
          ) : null}

          {topHabits.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-text-muted">Daily consistency</p>
              <div className="flex flex-wrap gap-1.5">
                {topHabits.map((habit) => {
                  const doneToday = habit.completedDates.includes(today)
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onToggleHabit(habit.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-ui',
                        doneToday
                          ? 'border-brand-teal/40 bg-brand-teal/12 text-foreground'
                          : 'border-border bg-surface-secondary/60 text-text-secondary hover:bg-hover hover:text-foreground',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 items-center justify-center rounded-md border',
                          doneToday
                            ? 'border-brand-teal bg-brand-teal text-white'
                            : 'border-input bg-card',
                        )}
                      >
                        {doneToday ? <Check className="h-2.5 w-2.5" strokeWidth={2.75} /> : null}
                      </span>
                      <span className="max-w-[120px] truncate">{habit.title}</span>
                      <span className="font-mono text-[10px] text-text-muted">{habit.streak}d</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </BentoCard>
  )
}
