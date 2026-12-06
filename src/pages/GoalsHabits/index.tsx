import { Check, Plus, Target } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LIFE_DEMO_LABEL } from '@/data/life'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { addDays, toDateKey } from '@/lib/calendar-utils'
import {
  GOAL_HORIZONS,
  GOAL_STATUSES,
  formatShortDate,
  statusLabel,
  todayISO,
} from '@/lib/workspace-utils'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Goal, GoalHorizon, GoalStatus, Habit } from '@/types'

export function GoalsHabitsPage() {
  const {
    goals,
    habits,
    addGoal,
    updateGoal,
    deleteGoal,
    addHabit,
    deleteHabit,
    toggleHabitDate,
  } = useWorkspace()
  const [goalOpen, setGoalOpen] = useState(false)
  const [habitOpen, setHabitOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null)
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null)
  const [horizonFilter, setHorizonFilter] = useState<GoalHorizon | 'all'>('all')
  const [goalDraft, setGoalDraft] = useState({
    title: '',
    description: '',
    horizon: 'weekly' as GoalHorizon,
    status: 'active' as GoalStatus,
    progress: 0,
    deadline: '',
  })
  const [habitTitle, setHabitTitle] = useState('')

  const filteredGoals = useMemo(
    () =>
      goals.filter((goal) =>
        horizonFilter === 'all' ? true : goal.horizon === horizonFilter,
      ),
    [goals, horizonFilter],
  )

  const today = todayISO()
  const habitsDoneToday = habits.filter((habit) => habit.completedDates.includes(today)).length
  const habitRate = habits.length
    ? Math.round((habitsDoneToday / habits.length) * 100)
    : 0

  const last7 = Array.from({ length: 7 }, (_, index) =>
    toDateKey(addDays(new Date(), index - 6)),
  )

  const openGoalCreate = useCallback(() => {
    setEditingGoal(null)
    setGoalDraft({
      title: '',
      description: '',
      horizon: 'weekly',
      status: 'active',
      progress: 0,
      deadline: '',
    })
    setGoalOpen(true)
  }, [])

  useCreateQueryFlag(openGoalCreate)

  const [searchParams, setSearchParams] = useSearchParams()
  useEffect(() => {
    if (searchParams.get('create') === 'habit') {
      setHabitOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('create')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Goals & Habits"
        description="Build consistency with goals, streaks, and motivating progress feedback."
        badge={LIFE_DEMO_LABEL}
        actions={
          <>
            <Button variant="outline" onClick={() => setHabitOpen(true)}>
              <Plus /> Habit
            </Button>
            <Button onClick={openGoalCreate}>
              <Plus /> Goal
            </Button>
          </>
        }
      />

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.4fr]">
        <div className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-4">
            <ProgressRing value={habitRate} size={88} label="today" />
            <div>
              <h2 className="text-[15px] font-medium text-foreground">Habit consistency</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {habitsDoneToday} of {habits.length} habits done today
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-medium text-foreground">Goals</h2>
            <Select
              value={horizonFilter}
              onChange={(event) => setHorizonFilter(event.target.value as GoalHorizon | 'all')}
              className="w-auto min-w-36"
              aria-label="Filter goals"
            >
              <option value="all">All horizons</option>
              {GOAL_HORIZONS.map((horizon) => (
                <option key={horizon} value={horizon}>
                  {horizon.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </div>
          {filteredGoals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No goals yet"
              description="Set a daily, weekly, monthly, or long-term goal."
              action={
                <Button onClick={openGoalCreate}>
                  <Plus /> Create goal
                </Button>
              }
            />
          ) : (
            <ul className="space-y-3">
              {filteredGoals.map((goal) => (
                <li key={goal.id} className="rounded-xl border border-border bg-background/60 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-foreground">{goal.title}</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        <StatusBadge label={goal.horizon.replace('_', ' ')} tone="info" />
                        <StatusBadge label={statusLabel(goal.status)} tone="mint" />
                        <Badge variant="outline">{formatShortDate(goal.deadline)}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingGoal(goal)
                          setGoalDraft({
                            title: goal.title,
                            description: goal.description,
                            horizon: goal.horizon,
                            status: goal.status,
                            progress: goal.progress,
                            deadline: goal.deadline ?? '',
                          })
                          setGoalOpen(true)
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeletingGoal(goal)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3">
                    <ProgressBar value={goal.progress} showLabel />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-foreground">Habits</h2>
            <p className="text-sm text-muted-foreground">Tap today to complete. Streaks update instantly.</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {habits.map((habit) => {
            const doneToday = habit.completedDates.includes(today)
            return (
              <article
                key={habit.id}
                className={cn(
                  'rounded-lg border p-4 transition-colors',
                  doneToday ? 'border-brand-blue/30 bg-soft' : 'border-border bg-background/60',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{habit.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {habit.frequency} · {habit.streak} day streak
                    </p>
                  </div>
                  <Button
                    size="icon-sm"
                    variant={doneToday ? 'default' : 'outline'}
                    aria-label={`Toggle ${habit.title}`}
                    onClick={() => {
                      toggleHabitDate(habit.id)
                      toast.message(doneToday ? 'Marked incomplete' : 'Habit completed')
                    }}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-4 flex gap-1">
                  {last7.map((date) => {
                    const done = habit.completedDates.includes(date)
                    return (
                      <div
                        key={date}
                        title={date}
                        className={cn(
                          'h-7 flex-1 rounded-md',
                          done ? 'bg-primary' : 'bg-muted',
                        )}
                      />
                    )
                  })}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-3"
                  onClick={() => setDeletingHabit(habit)}
                >
                  Delete habit
                </Button>
              </article>
            )
          })}
        </div>
      </section>

      <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingGoal ? 'Edit goal' : 'Create goal'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={goalDraft.title}
                onChange={(event) => setGoalDraft((prev) => ({ ...prev, title: event.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={goalDraft.description}
                onChange={(event) =>
                  setGoalDraft((prev) => ({ ...prev, description: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Horizon</Label>
                <Select
                  value={goalDraft.horizon}
                  onChange={(event) =>
                    setGoalDraft((prev) => ({
                      ...prev,
                      horizon: event.target.value as GoalHorizon,
                    }))
                  }
                >
                  {GOAL_HORIZONS.map((horizon) => (
                    <option key={horizon} value={horizon}>
                      {horizon.replace('_', ' ')}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={goalDraft.status}
                  onChange={(event) =>
                    setGoalDraft((prev) => ({
                      ...prev,
                      status: event.target.value as GoalStatus,
                    }))
                  }
                >
                  {GOAL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Progress %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={goalDraft.progress}
                  onChange={(event) =>
                    setGoalDraft((prev) => ({
                      ...prev,
                      progress: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Deadline</Label>
                <Input
                  type="date"
                  value={goalDraft.deadline}
                  onChange={(event) =>
                    setGoalDraft((prev) => ({ ...prev, deadline: event.target.value }))
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGoalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!goalDraft.title.trim()) {
                  toast.error('Goal title is required')
                  return
                }
                const payload = {
                  title: goalDraft.title,
                  description: goalDraft.description,
                  horizon: goalDraft.horizon,
                  status: goalDraft.status,
                  progress: Math.max(0, Math.min(100, goalDraft.progress)),
                  deadline: goalDraft.deadline || null,
                }
                if (editingGoal) {
                  updateGoal(editingGoal.id, payload)
                  toast.success('Goal updated')
                } else {
                  addGoal(payload)
                  toast.success('Goal created')
                }
                setGoalOpen(false)
              }}
            >
              Save goal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={habitOpen} onOpenChange={setHabitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create habit</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Habit name</Label>
            <Input
              value={habitTitle}
              onChange={(event) => setHabitTitle(event.target.value)}
              placeholder="e.g. Morning stretch"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setHabitOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!habitTitle.trim()) {
                  toast.error('Habit name is required')
                  return
                }
                addHabit({ title: habitTitle, frequency: 'daily' })
                toast.success('Habit created')
                setHabitTitle('')
                setHabitOpen(false)
              }}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deletingGoal)}
        onOpenChange={(open) => !open && setDeletingGoal(null)}
        title="Delete goal?"
        description="This removes the goal from your tracker."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingGoal) return
          deleteGoal(deletingGoal.id)
          toast.success('Goal deleted')
          setDeletingGoal(null)
        }}
      />

      <ConfirmationDialog
        open={Boolean(deletingHabit)}
        onOpenChange={(open) => !open && setDeletingHabit(null)}
        title="Delete habit?"
        description="This removes the habit and its streak history."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingHabit) return
          deleteHabit(deletingHabit.id)
          toast.success('Habit deleted')
          setDeletingHabit(null)
        }}
      />
    </div>
  )
}
