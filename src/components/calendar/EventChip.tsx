import { Link } from 'react-router-dom'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { eventTypeLabel } from '@/lib/calendar-utils'
import { cn } from '@/lib/utils'
import { formatDisplayDate } from '@/lib/workspace-utils'
import type { CalendarEvent } from '@/types'

type EventChipProps = {
  event: CalendarEvent
  dense?: boolean
  onEditEvent?: (event: CalendarEvent) => void
  onDeleteEvent?: (event: CalendarEvent) => void
  onOpenTask?: (taskId: string) => void
}

const typeStyles = {
  task: 'bg-[color-mix(in_srgb,var(--brand-teal)_16%,transparent)] text-brand-midnight border-brand-teal/30 dark:text-brand-teal',
  project:
    'bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] text-warning border-[color-mix(in_srgb,var(--warning)_30%,transparent)]',
  event:
    'bg-[color-mix(in_srgb,var(--brand-blue)_14%,transparent)] text-brand-blue border-brand-blue/30',
} as const

export function EventChip({
  event,
  dense = false,
  onEditEvent,
  onDeleteEvent,
  onOpenTask,
}: EventChipProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          draggable
          onDragStart={(dragEvent) => {
            dragEvent.dataTransfer.setData(
              'application/x-mwh-cal',
              JSON.stringify({
                id: event.id,
                type: event.type,
                sourceId: event.sourceId,
              }),
            )
            dragEvent.dataTransfer.effectAllowed = 'move'
          }}
          onClick={(eventClick) => eventClick.stopPropagation()}
          className={cn(
            'block w-full min-w-0 truncate rounded-md border px-1.5 text-left font-medium transition-ui hover:brightness-105',
            dense ? 'py-0.5 text-[10px]' : 'py-1 text-[11px]',
            typeStyles[event.type],
          )}
        >
          {event.title}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 space-y-2.5">
        <div>
          <p className="text-card-title text-foreground">{event.title}</p>
          <p className="mt-0.5 text-meta">
            {eventTypeLabel(event.type)} · {formatDisplayDate(event.date)}
          </p>
        </div>
        {event.priority ? <PriorityBadge priority={event.priority} /> : null}
        {event.description ? (
          <p className="text-meta leading-relaxed text-foreground/90">{event.description}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2">
          {event.type === 'task' && event.sourceId && onOpenTask ? (
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={() => onOpenTask(event.sourceId as string)}
            >
              Open task
            </Button>
          ) : null}

          {event.type === 'project' && event.sourceId ? (
            <Button asChild size="sm" variant="soft">
              <Link to={`/projects/${event.sourceId}`}>Open project</Link>
            </Button>
          ) : null}

          {event.type === 'event' && onEditEvent ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onEditEvent(event)}
            >
              Edit
            </Button>
          ) : null}

          {event.type === 'event' && onDeleteEvent ? (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => onDeleteEvent(event)}
            >
              Delete
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
