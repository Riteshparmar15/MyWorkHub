import { motion } from 'framer-motion'
import { Plus, SunMedium } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { ProgressBar } from '@/components/common/ProgressBar'
import { ProgressRing } from '@/components/common/ProgressRing'
import { TaskCard } from '@/components/tasks/TaskCard'
import { TaskFormDialog } from '@/components/tasks/TaskFormDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { demoTimeBlocks, WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { formatDashboardDate } from '@/data/dashboard'
import { isSameDay, priorityRank, todayISO } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Task } from '@/types'
import { cn } from '@/lib/utils'

const blockStyles = {
  focus: 'border-primary/30 bg-soft/50',
  meeting: 'border-sky-500/30 bg-sky-500/10',
  break: 'border-mint/40 bg-mint/20',
  admin: 'border-border bg-muted/50',
} as const

export function MyDayPage() {
  const { tasks, projects, addTask, updateTask, deleteTask, toggleTaskComplete } = useWorkspace()
  const [focus, setFocus] = useState('Ship Phase 3 core workspace with calm, usable flows.')
  const [quickTitle, setQuickTitle] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  const todayTasks = useMemo(() => {
    return tasks
      .filter(
        (task) =>
          task.status !== 'archived' &&
          (task.myDay || isSameDay(task.dueDate) || isSameDay(task.startDate)),
      )
      .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
  }, [tasks])

  const priorityTasks = todayTasks.filter(
    (task) =>
      task.status !== 'completed' && (task.priority === 'high' || task.priority === 'urgent'),
  )
  const openTasks = todayTasks.filter((task) => task.status !== 'completed')
  const completedTasks = todayTasks.filter((task) => task.status === 'completed')
  const progress = todayTasks.length
    ? Math.round((completedTasks.length / todayTasks.length) * 100)
    : 0

  const handleQuickCreate = () => {
    const title = quickTitle.trim()
    if (!title) return
    addTask({
      title,
      description: '',
      priority: 'medium',
      status: 'todo',
      category: 'Personal',
      projectId: null,
      dueDate: todayISO(),
      startDate: todayISO(),
      myDay: true,
    })
    setQuickTitle('')
    toast.success('Added to My Day')
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="My Day"
        description={formatDashboardDate()}
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <Button
            onClick={() => {
              setEditingTask(null)
              setFormOpen(true)
            }}
          >
            <Plus /> New task
          </Button>
        }
      />

      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-primary">
              <SunMedium className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-foreground">Daily focus</p>
              <Input
                value={focus}
                onChange={(event) => setFocus(event.target.value)}
                aria-label="Daily focus"
              />
              <p className="text-xs text-muted-foreground">
                One sentence that defines a successful day.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-card"
        >
          <ProgressRing value={progress} size={84} label="done" />
          <div>
            <p className="text-sm font-semibold text-foreground">Daily progress</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {completedTasks.length} completed · {openTasks.length} remaining
            </p>
            <div className="mt-3">
              <ProgressBar value={progress} />
            </div>
          </div>
        </motion.div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
        <p className="mb-2 text-sm font-medium text-foreground">Quick task</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
            placeholder="Add something for today..."
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleQuickCreate()
              }
            }}
          />
          <Button onClick={handleQuickCreate}>
            <Plus /> Add to today
          </Button>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Today&apos;s tasks</h2>
            <Badge variant="outline">{todayTasks.length}</Badge>
          </div>
          {todayTasks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              Nothing scheduled for today yet. Add a quick task above.
            </p>
          ) : (
            <div className="space-y-3">
              {todayTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  projects={projects}
                  onOpen={(item) => {
                    setEditingTask(item)
                    setFormOpen(true)
                  }}
                  onToggleComplete={(id) => {
                    toggleTaskComplete(id)
                    toast.success('Task updated')
                  }}
                  onEdit={(item) => {
                    setEditingTask(item)
                    setFormOpen(true)
                  }}
                  onDelete={(item) => {
                    deleteTask(item.id)
                    toast.success('Task deleted')
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-semibold text-foreground">Priority now</h2>
            <p className="mt-1 text-sm text-muted-foreground">High and urgent items still open</p>
            <ul className="mt-4 space-y-2">
              {priorityTasks.length === 0 ? (
                <li className="text-sm text-muted-foreground">No urgent leftovers. Nice.</li>
              ) : (
                priorityTasks.map((task) => (
                  <li
                    key={task.id}
                    className="rounded-xl border border-border bg-background/70 px-3 py-2.5 text-sm"
                  >
                    <p className="font-medium text-foreground">{task.title}</p>
                    <p className="mt-1 text-xs capitalize text-muted-foreground">{task.priority}</p>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-semibold text-foreground">Time blocks</h2>
            <p className="mt-1 text-sm text-muted-foreground">Demo schedule for today</p>
            <ul className="mt-4 space-y-2">
              {demoTimeBlocks.map((block) => (
                <li
                  key={block.id}
                  className={cn(
                    'rounded-xl border px-3 py-2.5',
                    blockStyles[block.type],
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">{block.title}</p>
                    <span className="text-xs text-muted-foreground">
                      {block.start}–{block.end}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-semibold text-foreground">Completed today</h2>
            <ul className="mt-3 space-y-2">
              {completedTasks.length === 0 ? (
                <li className="text-sm text-muted-foreground">Finish one thing to start the list.</li>
              ) : (
                completedTasks.map((task) => (
                  <li key={task.id} className="text-sm text-muted-foreground line-through">
                    {task.title}
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="rounded-2xl border border-primary/20 bg-soft/40 p-5">
            <h2 className="text-base font-semibold text-foreground">End-of-day summary</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Focus: {focus || 'Not set yet.'}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              You cleared {completedTasks.length} of {todayTasks.length || 0} My Day tasks
              ({progress}%). {openTasks.length} still open for carry-over.
            </p>
          </div>
        </div>
      </section>

      <TaskFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        initialTask={editingTask}
        defaults={{ myDay: true, dueDate: todayISO(), startDate: todayISO() }}
        onSubmit={(draft) => {
          if (editingTask) {
            updateTask(editingTask.id, { ...draft, myDay: true })
            toast.success('Task saved')
          } else {
            addTask({ ...draft, myDay: true })
            toast.success('Task created')
          }
        }}
      />
    </div>
  )
}
