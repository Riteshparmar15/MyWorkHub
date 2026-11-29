import { Check, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatShortDate, todayISO } from '@/lib/workspace-utils'
import type { Goal, Habit } from '@/types'

type GoalsHabitsSummaryProps = {
  goals: Goal[]
  habits: Habit[]
  onToggleHabit: (habitId: string) => void
}

export function GoalsHabitsSummary({ goals, habits, onToggleHabit }: GoalsHabitsSummaryProps) {
  const today = todayISO()
  const activeGoals = goals.filter((goal) => goal.status === 'active').slice(0, 3)
  const habitsDone = habits.filter((habit) => habit.completedDates.includes(today)).length
  const habitRate = habits.length ? Math.round((habitsDone / habits.length) * 100) : 0

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Goals &amp; habits</h2>
          <p className="mt-0.5 text-meta">Progress and daily consistency</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/goals">Open</Link>
        </Button>
      </div>

      {goals.length === 0 && habits.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals or habits yet"
          description="Create a goal or daily habit to track consistency here."
          className="py-8"
          action={
            <Button asChild size="sm">
              <Link to="/goals?create=1">Add goal</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5 rounded-md border border-border bg-surface-secondary/70 p-3">
            <ProgressRing value={habitRate} size={56} strokeWidth={5} label="today" />
            <div className="min-w-0 flex-1">
              <p className="text-card-title text-foreground">
                {habitsDone} of {habits.length} habits completed today
              </p>
              <p className="mt-0.5 text-meta">
                {activeGoals.length} active {activeGoals.length === 1 ? 'goal' : 'goals'} tracked
              </p>
            </div>
          </div>

          {activeGoals.length > 0 ? (
            <div className="space-y-3">
              {activeGoals.map((goal) => (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-foreground">{goal.title}</p>
                    <span className="shrink-0 text-[11px] text-text-muted">
                      {goal.deadline ? formatShortDate(goal.deadline) : goal.horizon.replace('_', ' ')}
                    </span>
                  </div>
                  <ProgressBar value={goal.progress} showLabel />
                </div>
              ))}
            </div>
          ) : null}

          {habits.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {habits.slice(0, 4).map((habit) => {
                const doneToday = habit.completedDates.includes(today)
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-ui',
                      doneToday
                        ? 'border-brand-teal/40 bg-soft'
                        : 'border-border bg-surface-secondary/60 hover:bg-hover',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {habit.title}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        {habit.streak}d streak · {doneToday ? 'Done' : 'Pending'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border',
                        doneToday
                          ? 'border-brand-teal bg-brand-teal text-white'
                          : 'border-border bg-card text-muted-foreground',
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
