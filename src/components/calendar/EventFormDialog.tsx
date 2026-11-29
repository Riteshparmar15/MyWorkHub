import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { localTodayKey } from '@/lib/calendar-utils'
import { PRIORITIES } from '@/lib/workspace-utils'
import type { CalendarEvent, Priority } from '@/types'

type EventFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialEvent?: CalendarEvent | null
  defaultDate?: string
  onSubmit: (draft: {
    title: string
    date: string
    priority: Priority
    description: string
  }) => void
}

export function EventFormDialog({
  open,
  onOpenChange,
  initialEvent,
  defaultDate,
  onSubmit,
}: EventFormDialogProps) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate || localTodayKey())
  const [priority, setPriority] = useState<Priority>('medium')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(initialEvent?.title ?? '')
    setDate(initialEvent?.date ?? defaultDate ?? localTodayKey())
    setPriority(initialEvent?.priority ?? 'medium')
    setDescription(initialEvent?.description ?? '')
    setError('')
  }, [open, initialEvent, defaultDate])

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) {
      setError('Event title is required')
      return
    }
    if (!date) {
      setError('Date is required')
      return
    }
    onSubmit({
      title: title.trim(),
      date,
      priority,
      description: description.trim(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initialEvent ? 'Edit event' : 'Create event'}</DialogTitle>
          <DialogDescription>
            Schedule a calendar event, meeting, or milestone.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cal-event-title">Title</Label>
            <Input
              id="cal-event-title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (error) setError('')
              }}
              placeholder="e.g. Client design review"
            />
            {error ? (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cal-event-date">Date</Label>
              <Input
                id="cal-event-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cal-event-priority">Priority</Label>
              <Select
                id="cal-event-priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value as Priority)}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cal-event-desc">Description</Label>
            <Textarea
              id="cal-event-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Optional notes or location"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{initialEvent ? 'Save changes' : 'Create event'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
