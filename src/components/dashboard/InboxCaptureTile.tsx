import { Archive, ArrowRight, Inbox, NotebookPen, Plus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatRelativeTime } from '@/lib/dashboard-utils'
import type { InboxItem } from '@/types'

type InboxCaptureTileProps = {
  items: InboxItem[]
  index?: number
  className?: string
  onCapture: (content: string) => void
  onConvertToTask: (id: string) => void
  onConvertToNote: (id: string) => void
  onArchive: (id: string) => void
}

export function InboxCaptureTile({
  items,
  index = 6,
  className,
  onCapture,
  onConvertToTask,
  onConvertToNote,
  onArchive,
}: InboxCaptureTileProps) {
  const [draft, setDraft] = useState('')

  const activeItems = useMemo(
    () =>
      items
        .filter((item) => !item.archived)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [items],
  )

  const totalPending = useMemo(
    () => items.filter((item) => !item.archived).length,
    [items],
  )

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onCapture(trimmed)
    setDraft('')
  }

  return (
    <BentoCard index={index} ariaLabel="Inbox captures" className={className}>
      <BentoCardHeader
        title="Inbox"
        subtitle={
          totalPending === 0
            ? 'Inbox zero achieved'
            : `${totalPending} unsorted ${totalPending === 1 ? 'capture' : 'captures'}`
        }
        icon={<Inbox className="h-4 w-4" />}
        badge={
          totalPending > 0 ? (
            <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
              {totalPending}
            </span>
          ) : null
        }
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/inbox">Triage all</Link>
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="mb-3 flex items-center gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Dump an idea, link, or reminder..."
          aria-label="Capture to inbox"
          className="h-9 rounded-xl bg-surface-secondary/70 text-[13px]"
        />
        <Button type="submit" size="sm" className="h-9 rounded-xl px-3" disabled={!draft.trim()}>
          <Plus className="h-3.5 w-3.5" />
          Capture
        </Button>
      </form>

      <div className="flex-1">
        {activeItems.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Inbox zero"
            description="Capture unprocessed thoughts above and triage them into tasks or notes anytime."
            className="py-5"
          />
        ) : (
          <ul className="space-y-2">
            {activeItems.map((item) => (
              <li
                key={item.id}
                className="group rounded-xl border border-border/75 bg-surface-secondary/45 px-3 py-2.5 transition-colors hover:bg-hover/65"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[13px] font-medium text-foreground">
                      {item.content}
                    </p>
                    <p className="mt-0.5 text-[10px] text-text-muted">
                      {item.itemType ?? 'idea'} · {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 rounded-lg px-2 text-[11px]"
                      onClick={() => onConvertToTask(item.id)}
                      title="Convert to task"
                    >
                      <ArrowRight className="h-3 w-3" />
                      Task
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={() => onConvertToNote(item.id)}
                      aria-label={`Save "${item.content}" as note`}
                      title="Save as note"
                    >
                      <NotebookPen className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                      onClick={() => onArchive(item.id)}
                      aria-label={`Archive "${item.content}"`}
                      title="Archive"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BentoCard>
  )
}
