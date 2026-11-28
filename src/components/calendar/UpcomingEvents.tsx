import { CalendarClock } from 'lucide-react'
import { EventChip } from '@/components/calendar/EventChip'
import { eventTypeLabel } from '@/lib/calendar-utils'
import { formatShortDate } from '@/lib/workspace-utils'
import type { CalendarEvent } from '@/types'

type UpcomingEventsProps = {
  events: CalendarEvent[]
}

export function UpcomingEvents({ events }: UpcomingEventsProps) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="mb-4 flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-primary" />
        <div>
          <h2 className="text-base font-semibold text-foreground">Upcoming</h2>
          <p className="text-sm text-muted-foreground">Deadlines and events ahead</p>
        </div>
      </div>

      {events.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">
          Nothing upcoming from today onward.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {events.map((event) => (
            <li key={event.id} className="rounded-xl border border-border bg-background/60 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  {formatShortDate(event.date)} · {eventTypeLabel(event.type)}
                </span>
              </div>
              <EventChip event={event} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
