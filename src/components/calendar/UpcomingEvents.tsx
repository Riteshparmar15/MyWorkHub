import { CalendarClock } from 'lucide-react'
import { EventChip } from '@/components/calendar/EventChip'
import { eventTypeLabel } from '@/lib/calendar-utils'
import { formatShortDate } from '@/lib/workspace-utils'
import type { CalendarEvent } from '@/types'

type UpcomingEventsProps = {
  events: CalendarEvent[]
  onEditEvent?: (event: CalendarEvent) => void
  onDeleteEvent?: (event: CalendarEvent) => void
  onOpenTask?: (taskId: string) => void
}

export function UpcomingEvents({
  events,
  onEditEvent,
  onDeleteEvent,
  onOpenTask,
}: UpcomingEventsProps) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-brand-blue" />
        <div>
          <h2 className="text-section-title text-foreground">Upcoming</h2>
          <p className="text-meta">Deadlines and events ahead</p>
        </div>
      </div>

      {events.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-3 py-8 text-center text-meta">
          Nothing upcoming from today onward.
        </p>
      ) : (
        <ul className="space-y-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="rounded-md border border-border bg-surface-secondary/60 p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] text-text-secondary">
                  {formatShortDate(event.date)} · {eventTypeLabel(event.type)}
                </span>
              </div>
              <EventChip
                event={event}
                onEditEvent={onEditEvent}
                onDeleteEvent={onDeleteEvent}
                onOpenTask={onOpenTask}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
