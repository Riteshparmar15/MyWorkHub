import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, CheckSquare, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { formatShortDate, isSameDay, priorityRank, todayISO } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type TaskTab = 'today' | 'open' | 'completed'

type PriorityTasksTileProps = {
  tasks: Task[]
  projects: Project[]
  index?: number
  className?: string
  onQuickAdd: (title: string) => void
  onToggleComplete: (id: string) => void
  onOpenTask: (task: Task) => void
  onEditTask: (task: Task) => void
  onDeleteTask: (task: Task) => void
  onOpenFullDialog: () => void
}

export function PriorityTasksTile({
  tasks,
  projects,
  index = 0,
  className,
  onQuickAdd,
  onToggleComplete,
  onOpenTask,
  onEditTask,
  onDeleteTask,
  onOpenFullDialog,
}: PriorityTasksTileProps) {
  const shouldReduceMotion = useReducedMotion()
  const [tab, setTab] = useState<TaskTab>('today')
  const [quickTitle, setQuickTitle] = useState('')
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null)
  const today = todayISO()

  const projectMap = useMemo(() => {
    const map = new Map<string, Project>()
    for (const p of projects) map.set(p.id, p)
    return map
  }, [projects])

  const nonArchived = useMemo(
    () => tasks.filter((t) => t.status !== 'archived'),
    [tasks],
  )

  const todayQueue = useMemo(
    () =>
      nonArchived.filter(
        (t) =>
          Boolean(t.myDay) ||
          isSameDay(t.dueDate, today) ||
          isSameDay(t.startDate, today) ||
          t.priority === 'urgent',
      ),
    [nonArchived, today],
  )

  const completedTodayCount = useMemo(
    () => todayQueue.filter((t) => t.status === 'completed').length,
    [todayQueue],
  )

  const progressPct = todayQueue.length
    ? Math.round((completedTodayCount / todayQueue.length) * 100)
    : 0

  const visibleTasks = useMemo(() => {
    let list: Task[]
    switch (tab) {
      case 'open':
        list = nonArchived.filter((t) => t.status !== 'completed')
        break
      case 'completed':
        list = nonArchived.filter((t) => t.status === 'completed')
        break
      default:
        list = todayQueue
        break
    }
    return [...list]
      .sort((a, b) => {
        if ((a.status === 'completed') !== (b.status === 'completed')) {
          return a.status === 'completed' ? 1 : -1
        }
        return priorityRank(a.priority) - priorityRank(b.priority)
      })
      .slice(0, 8)
  }, [nonArchived, todayQueue, tab])

  const handleSubmitQuick = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = quickTitle.trim()
    if (!trimmed) return
    onQuickAdd(trimmed)
    setQuickTitle('')
  }

  const handleToggle = (task: Task) => {
    if (task.status !== 'completed') {
      setJustCompletedId(task.id)
      window.setTimeout(() => {
        setJustCompletedId((cur) => (cur === task.id ? null : cur))
      }, 650)
    }
    onToggleComplete(task.id)
  }

  return (
    <BentoCard index={index} ariaLabel="Priority tasks" className={className}>
      <BentoCardHeader
        title="Priority Tasks"
        subtitle={
          todayQueue.length > 0
            ? `${completedTodayCount} of ${todayQueue.length} completed today`
            : 'Focus on what moves the needle today'
        }
        icon={<CheckSquare className="h-4 w-4" />}
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-teal/12 px-2 py-0.5 text-[11px] font-medium text-success">
            {todayQueue.length > 0 ? `${completedTodayCount}/${todayQueue.length}` : '0/0'}
          </span>
        }
        action={
          <div className="flex items-center gap-1">
            <Button type="button" variant="outline" size="sm" onClick={onOpenFullDialog}>
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Detailed</span>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/tasks">All</Link>
            </Button>
          </div>
        }
      />

      {/* Calm linear progress indicator */}
      <div className="mb-3.5 space-y-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-brand-teal"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* Inline Quick Add + Tabs */}
      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSubmitQuick} className="flex flex-1 items-center gap-2">
          <Input
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Quick add a priority task..."
            aria-label="Quick add a priority task"
            className="h-9 rounded-xl bg-surface-secondary/70 text-[13px]"
          />
          <Button type="submit" size="sm" className="h-9 rounded-xl px-3" disabled={!quickTitle.trim()}>
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </form>

        <div
          role="tablist"
          aria-label="Priority task filter"
          className="inline-flex shrink-0 rounded-xl bg-muted/75 p-1"
        >
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'open', label: 'All open' },
              { id: 'completed', label: 'Done' },
            ] as const
          ).map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-medium transition-ui',
                  active
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-text-secondary hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Task Checklist */}
      <div className="flex-1 overflow-y-auto pr-0.5">
        {visibleTasks.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title={tab === 'completed' ? 'Nothing completed yet' : 'Clear priority queue'}
            description={
              tab === 'completed'
                ? 'Complete a task above to celebrate your progress here.'
                : 'Type in the quick add bar above to capture your top priority for today.'
            }
            className="py-10"
          />
        ) : (
          <ul className="divide-y divide-border/70">
            <AnimatePresence initial={false}>
              {visibleTasks.map((task) => {
                const done = task.status === 'completed'
                const project = task.projectId ? projectMap.get(task.projectId) : undefined
                const isOverdue = Boolean(!done && task.dueDate && task.dueDate < today)
                const celebrating = justCompletedId === task.id

                return (
                  <motion.li
                    key={task.id}
                    layout={!shouldReduceMotion}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.16 }}
                    className={cn(
                      'group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-hover/65',
                      celebrating && 'bg-brand-teal/12',
                    )}
                  >
                    <motion.button
                      type="button"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.86 }}
                      onClick={() => handleToggle(task)}
                      aria-label={done ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-150',
                        done
                          ? 'border-brand-teal bg-brand-teal text-white shadow-xs'
                          : 'border-input bg-background hover:border-primary',
                      )}
                    >
                      {done ? (
                        <motion.span
                          initial={shouldReduceMotion ? false : { scale: 0.5 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.75} />
                        </motion.span>
                      ) : null}
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => onOpenTask(task)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={cn(
                          'truncate text-[13px] font-medium transition-colors',
                          done
                            ? 'text-text-muted line-through'
                            : 'text-foreground group-hover:text-primary',
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
                        {project ? <span className="truncate">{project.name}</span> : null}
                        {task.dueDate ? (
                          <span className={cn(isOverdue && 'font-medium text-danger')}>
                            {isOverdue ? 'Overdue · ' : ''}
                            {formatShortDate(task.dueDate)}
                          </span>
                        ) : null}
                        {task.status === 'in_progress' ? (
                          <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            In progress
                          </span>
                        ) : null}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <PriorityBadge priority={task.priority} />
                      <div className="flex items-center opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => onEditTask(task)}
                          aria-label={`Edit ${task.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="h-7 w-7 text-muted-foreground hover:text-danger"
                          onClick={() => onDeleteTask(task)}
                          aria-label={`Delete ${task.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </BentoCard>
  )
}
