import { CalendarClock, Clock, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { CalendarEvent, TimeBlock } from '@/types'

type ScheduleTimelineTileProps = {
  dateKey: string
  blocks: TimeBlock[]
  events: CalendarEvent[]
  index?: number
  className?: string
  onAddBlock: (block: Omit<TimeBlock, 'id'>) => void
  onRemoveBlock: (blockId: string) => void
}

const blockStyleMap: Record<
  TimeBlock['type'],
  { border: string; bg: string; pill: string; label: string }
> = {
  focus: {
    border: 'border-l-primary',
    bg: 'bg-primary/[0.06]',
    pill: 'bg-primary/12 text-primary',
    label: 'Deep Work',
  },
  meeting: {
    border: 'border-l-info',
    bg: 'bg-info/[0.06]',
    pill: 'bg-info/12 text-info',
    label: 'Meeting',
  },
  break: {
    border: 'border-l-brand-teal',
    bg: 'bg-brand-teal/[0.08]',
    pill: 'bg-brand-teal/15 text-success',
    label: 'Break',
  },
  admin: {
    border: 'border-l-warning',
    bg: 'bg-warning/[0.07]',
    pill: 'bg-warning/15 text-warning',
    label: 'Admin',
  },
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return 0
  return h * 60 + m
}

function formatNowHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function ScheduleTimelineTile({
  dateKey,
  blocks,
  events,
  index = 1,
  className,
  onAddBlock,
  onRemoveBlock,
}: ScheduleTimelineTileProps) {
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('10:30')
  const [type, setType] = useState<TimeBlock['type']>('focus')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const nowTime = formatNowHHMM(now)
  const nowMinutes = now.getHours() * 60 + now.getMinutes()

  const sortedBlocks = useMemo(
    () => [...blocks].sort((a, b) => toMinutes(a.start) - toMinutes(b.start)),
    [blocks],
  )

  const todayEvents = useMemo(
    () => events.filter((ev) => ev.date === dateKey),
    [events, dateKey],
  )

  const hasActiveBlock = useMemo(
    () =>
      sortedBlocks.some((b) => nowMinutes >= toMinutes(b.start) && nowMinutes <= toMinutes(b.end)),
    [sortedBlocks, nowMinutes],
  )

  const nextUpcomingIndex = useMemo(() => {
    if (hasActiveBlock) return -1
    return sortedBlocks.findIndex((b) => nowMinutes < toMinutes(b.start))
  }, [sortedBlocks, nowMinutes, hasActiveBlock])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    onAddBlock({ title: trimmed, start, end, type })
    setTitle('')
    setAdding(false)
  }

  return (
    <BentoCard index={index} ariaLabel="Today's schedule and time blocks" className={className}>
      <BentoCardHeader
        title="Schedule"
        subtitle={`${sortedBlocks.length} blocks · ${todayEvents.length} events`}
        icon={<CalendarClock className="h-4 w-4" />}
        action={
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="h-8 w-8 rounded-xl"
              onClick={() => setAdding((v) => !v)}
              aria-label={adding ? 'Close time block form' : 'Add time block'}
            >
              {adding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to="/calendar">Cal</Link>
            </Button>
          </div>
        }
      />

      {adding ? (
        <form
          onSubmit={handleSubmit}
          className="mb-3 space-y-2 rounded-xl border border-border bg-surface-secondary/70 p-3"
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Deep work, standup, break..."
            aria-label="Time block title"
            className="h-8 text-xs"
            autoFocus
          />
          <div className="grid grid-cols-3 gap-1.5">
            <Input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              aria-label="Start time"
              className="h-8 px-2 text-xs"
            />
            <Input
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              aria-label="End time"
              className="h-8 px-2 text-xs"
            />
            <Select
              value={type}
              onChange={(e) => setType(e.target.value as TimeBlock['type'])}
              aria-label="Block category"
              className="h-8 px-2 text-xs"
            >
              <option value="focus">Deep Work</option>
              <option value="meeting">Meeting</option>
              <option value="break">Break</option>
              <option value="admin">Admin</option>
            </Select>
          </div>
          <Button type="submit" size="sm" className="h-8 w-full rounded-lg text-xs" disabled={!title.trim()}>
            Add time block
          </Button>
        </form>
      ) : null}

      {/* Current time pill */}
      <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-primary">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="font-mono">Now · {nowTime}</span>
        <span className="h-px flex-1 bg-primary/25" />
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
        {sortedBlocks.length === 0 && todayEvents.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Open day ahead"
            description="Add Deep Work, meeting, or break blocks to structure your focus."
            className="py-8"
            action={
              <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add time block
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {sortedBlocks.map((block, idx) => {
              const style = blockStyleMap[block.type]
              const startMins = toMinutes(block.start)
              const endMins = toMinutes(block.end)
              const isCurrent = nowMinutes >= startMins && nowMinutes <= endMins
              const showMarkerBefore = idx === nextUpcomingIndex

              return (
                <li key={block.id} className="space-y-2">
                  {showMarkerBefore ? (
                    <div className="flex items-center gap-1.5 text-[10px] font-medium text-primary" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span className="h-px flex-1 bg-primary/40" />
                    </div>
                  ) : null}
                  <div
                    className={cn(
                      'group relative rounded-xl border border-border/80 border-l-[3px] px-3 py-2.5 transition-colors',
                      style.border,
                      style.bg,
                      isCurrent && 'ring-1 ring-primary/40',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-medium', style.pill)}>
                            {style.label}
                          </span>
                          {isCurrent ? (
                            <span className="text-[10px] font-semibold text-primary">Live</span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-[13px] font-medium text-foreground">
                          {block.title}
                        </p>
                        <p className="font-mono text-[11px] text-text-muted">
                          {block.start} – {block.end}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onRemoveBlock(block.id)}
                        aria-label={`Remove ${block.title}`}
                        className="h-7 w-7 opacity-100 text-muted-foreground hover:text-danger sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}

            {todayEvents.map((ev) => (
              <li
                key={ev.id}
                className="rounded-xl border border-border/80 border-l-[3px] border-l-brand-teal bg-surface-secondary/50 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-medium text-foreground">{ev.title}</p>
                  <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-text-secondary capitalize">
                    {ev.type}
                  </span>
                </div>
                {ev.description ? (
                  <p className="mt-0.5 truncate text-[11px] text-text-muted">{ev.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </BentoCard>
  )
}
