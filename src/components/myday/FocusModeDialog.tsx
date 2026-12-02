import { Calendar, CheckCircle2, Pause, Play, RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatDisplayDate, getProjectName, statusLabel } from '@/lib/workspace-utils'
import type { Project, Task } from '@/types'

type FocusModeDialogProps = {
  task: Task | null
  projects: Project[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onComplete: (taskId: string) => void
}

const PRESET_MINUTES = [25, 15, 5] as const

function formatSeconds(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function FocusModeDialog({
  task,
  projects,
  open,
  onOpenChange,
  onComplete,
}: FocusModeDialogProps) {
  const [durationMinutes, setDurationMinutes] = useState<number>(25)
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!open) {
      setRunning(false)
      return
    }
    setRunning(false)
    setSecondsLeft(durationMinutes * 60)
  }, [open, task?.id, durationMinutes])

  useEffect(() => {
    if (!running || !open) return
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, open])

  const completed = task?.status === 'completed'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            {task ? (
              <>
                <PriorityBadge priority={task.priority} />
                <StatusBadge label={statusLabel(task.status)} tone="mint" />
                <span className="text-meta">{getProjectName(projects, task.projectId)}</span>
              </>
            ) : (
              <StatusBadge label="Deep Work" tone="info" />
            )}
          </div>
          <DialogTitle className="pt-1 text-lg leading-snug">
            {task ? task.title : 'Distraction-free Focus Session'}
          </DialogTitle>
          <DialogDescription>
            {task
              ? task.description.trim() || 'No description provided for this task.'
              : 'Stay present on one outcome until the timer completes.'}
          </DialogDescription>
        </DialogHeader>

        {task ? (
          <div className="flex items-center gap-2 text-meta">
            <Calendar className="h-3.5 w-3.5 text-brand-blue" />
            <span>Due: {formatDisplayDate(task.dueDate)}</span>
          </div>
        ) : null}

        <div className="rounded-lg border border-border bg-surface-secondary p-5 text-center">
          <p className="text-label">Focus timer</p>
          <p className="mt-2 font-mono text-4xl font-semibold tracking-tight text-foreground">
            {formatSeconds(secondsLeft)}
          </p>

          <div className="mt-4 flex justify-center gap-2">
            {PRESET_MINUTES.map((mins) => (
              <Button
                key={mins}
                type="button"
                size="sm"
                variant={durationMinutes === mins ? 'soft' : 'outline'}
                onClick={() => {
                  setRunning(false)
                  setDurationMinutes(mins)
                  setSecondsLeft(mins * 60)
                }}
              >
                {mins}m
              </Button>
            ))}
          </div>

          <div className="mt-4 flex justify-center gap-2">
            <Button
              type="button"
              variant={running ? 'outline' : 'default'}
              onClick={() => setRunning((prev) => !prev)}
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> {secondsLeft === 0 ? 'Restart' : 'Start'}
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRunning(false)
                setSecondsLeft(durationMinutes * 60)
              }}
              aria-label="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" /> Exit focus mode
          </Button>
          {task ? (
            <Button
              type="button"
              variant="mint"
              onClick={() => {
                onComplete(task.id)
                onOpenChange(false)
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              {completed ? 'Reopen task' : 'Complete task'}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
