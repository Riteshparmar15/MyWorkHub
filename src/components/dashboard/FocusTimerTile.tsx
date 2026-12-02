import { Maximize2, Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { Task } from '@/types'

type FocusTimerTileProps = {
  tasks: Task[]
  index?: number
  className?: string
  onOpenDistractionFree: (task: Task | null) => void
}

const PRESETS = [
  { label: '25m', minutes: 25 },
  { label: '15m', minutes: 15 },
  { label: '45m', minutes: 45 },
  { label: '5m', minutes: 5 },
] as const

function formatMMSS(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function FocusTimerTile({
  tasks,
  index = 2,
  className,
  onOpenDistractionFree,
}: FocusTimerTileProps) {
  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'completed' && t.status !== 'archived'),
    [tasks],
  )
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [durationMinutes, setDurationMinutes] = useState<number>(25)
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [running])

  const totalSeconds = durationMinutes * 60
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds)) : 0
  const size = 96
  const stroke = 6
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)

  const selectedTask = openTasks.find((t) => t.id === selectedTaskId) ?? openTasks[0] ?? null

  return (
    <BentoCard index={index} ariaLabel="Focus and deep work timer" className={className}>
      <BentoCardHeader
        title="Deep Work"
        subtitle={running ? 'Session in progress' : 'One-click focus timer'}
        icon={<Timer className="h-4 w-4" />}
        action={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
            onClick={() => onOpenDistractionFree(selectedTask)}
            aria-label="Open distraction-free focus mode"
            title="Distraction-free focus mode"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <div className="flex flex-1 flex-col items-center justify-between gap-3">
        {/* Circular Timer Ring */}
        <div className="relative flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              className="text-muted"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={cn(
                'transition-[stroke-dashoffset] duration-500 ease-out',
                running ? 'text-brand-teal' : 'text-primary',
              )}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-xl font-semibold tracking-tight text-foreground">
              {formatMMSS(secondsLeft)}
            </span>
            <span className="text-[10px] font-medium text-text-muted">
              {secondsLeft === 0 ? 'Complete' : running ? 'Focusing' : 'Ready'}
            </span>
          </div>
        </div>

        {/* Preset Pills */}
        <div className="flex flex-wrap justify-center gap-1">
          {PRESETS.map((preset) => {
            const active = durationMinutes === preset.minutes
            return (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => {
                  setRunning(false)
                  setDurationMinutes(preset.minutes)
                  setSecondsLeft(preset.minutes * 60)
                }}
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] font-medium transition-ui',
                  active
                    ? 'bg-soft text-primary'
                    : 'text-text-secondary hover:bg-hover hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>

        {/* Optional task anchor */}
        {openTasks.length > 0 ? (
          <Select
            value={selectedTaskId || selectedTask?.id || ''}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            aria-label="Focus task"
            className="h-8 rounded-xl bg-surface-secondary/70 text-xs"
          >
            {openTasks.slice(0, 8).map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </Select>
        ) : null}

        {/* Controls */}
        <div className="flex w-full items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={running ? 'outline' : 'default'}
            className="h-9 flex-1 rounded-xl"
            onClick={() => {
              if (secondsLeft === 0) {
                setSecondsLeft(durationMinutes * 60)
                setRunning(true)
              } else {
                setRunning((prev) => !prev)
              }
            }}
          >
            {running ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {secondsLeft === 0 ? 'Restart' : 'Start'}
              </>
            )}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            className="h-9 w-9 rounded-xl"
            onClick={() => {
              setRunning(false)
              setSecondsLeft(durationMinutes * 60)
            }}
            aria-label="Reset focus timer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </BentoCard>
  )
}
