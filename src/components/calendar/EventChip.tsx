import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { eventTypeLabel } from '@/lib/calendar-utils'
import { cn } from '@/lib/utils'
import type { CalendarEvent } from '@/types'

type EventChipProps = {
  event: CalendarEvent
  dense?: boolean
}

const typeStyles = {
  task: 'bg-primary/15 text-primary border-primary/20',
  project: 'bg-amber-500/15 text-amber-700 border-amber-500/20 dark:text-amber-300',
  event: 'bg-mint/30 text-foreground border-mint/40 dark:bg-mint/15',
} as const

export function EventChip({ event, dense = false }: EventChipProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(eventClick) => eventClick.stopPropagation()}
          className={cn(
            'w-full truncate rounded-md border px-1.5 text-left text-[10px] font-medium transition-colors hover:brightness-110',
            dense ? 'py-0.5' : 'py-1 text-[11px]',
            typeStyles[event.type],
          )}
        >
          {event.title}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="space-y-2">
        <div>
          <p className="text-sm font-semibold text-foreground">{event.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">{eventTypeLabel(event.type)}</p>
        </div>
        {event.priority ? <PriorityBadge priority={event.priority} /> : null}
        {event.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">{event.description}</p>
        ) : null}
        <p className="text-[11px] text-muted-foreground">{event.date}</p>
      </PopoverContent>
    </Popover>
  )
}
