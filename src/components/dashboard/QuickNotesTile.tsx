import { NotebookPen, Pin, Plus } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { BentoCard, BentoCardHeader } from '@/components/dashboard/BentoCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatRelativeTime } from '@/lib/dashboard-utils'
import { cn } from '@/lib/utils'
import type { Note, NoteDraft } from '@/types'

type QuickNotesTileProps = {
  notes: Note[]
  index?: number
  className?: string
  onCreateNote: (draft: NoteDraft) => void
  onTogglePin: (id: string) => void
}

export function QuickNotesTile({
  notes,
  index = 4,
  className,
  onCreateNote,
  onTogglePin,
}: QuickNotesTileProps) {
  const [content, setContent] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [pinned, setPinned] = useState(false)

  const recentNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return b.updatedAt.localeCompare(a.updatedAt)
      })
      .slice(0, 3)
  }, [notes])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const body = content.trim()
    if (!body) return
    const firstLine = body.split('\n')[0]?.trim() || 'Quick note'
    const title = firstLine.length > 48 ? `${firstLine.slice(0, 48)}…` : firstLine
    const tags = tagInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 3)

    onCreateNote({
      title,
      content: body,
      category: 'Ideas',
      tags,
      pinned,
    })
    setContent('')
    setTagInput('')
    setPinned(false)
  }

  return (
    <BentoCard index={index} ariaLabel="Quick notes and capture" className={className}>
      <BentoCardHeader
        title="Quick Notes"
        subtitle="Instant sticky capture"
        icon={<NotebookPen className="h-4 w-4" />}
        action={
          <Button asChild variant="ghost" size="sm">
            <Link to="/notes">All notes</Link>
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        className="mb-3 space-y-2 rounded-xl border border-border/80 bg-surface-secondary/75 p-2.5"
      >
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Jot down a thought, decision, or snippet..."
          aria-label="Quick note content"
          rows={2}
          className="min-h-[56px] resize-none border-0 bg-transparent p-1 text-xs shadow-none focus-visible:ring-0"
        />
        <div className="flex items-center gap-1.5">
          <Input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Tags (e.g. sprint, idea)"
            aria-label="Note tags"
            className="h-7 flex-1 rounded-lg bg-card/80 px-2 text-[11px]"
          />
          <Button
            type="button"
            variant={pinned ? 'soft' : 'ghost'}
            size="icon-sm"
            onClick={() => setPinned((p) => !p)}
            aria-label={pinned ? 'Unpin new note' : 'Pin new note'}
            aria-pressed={pinned}
            className="h-7 w-7 rounded-lg"
          >
            <Pin className={cn('h-3.5 w-3.5', pinned && 'text-primary')} />
          </Button>
          <Button type="submit" size="sm" className="h-7 rounded-lg px-2.5 text-xs" disabled={!content.trim()}>
            <Plus className="h-3 w-3" />
            Save
          </Button>
        </div>
      </form>

      <div className="flex-1 space-y-2">
        {recentNotes.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="No notes yet"
            description="Your pinned thoughts and instant captures appear here."
            className="py-5"
          />
        ) : (
          <ul className="space-y-2">
            {recentNotes.map((note) => (
              <li
                key={note.id}
                className="group rounded-xl border border-border/75 bg-surface-secondary/45 px-3 py-2.5 transition-colors hover:bg-hover/65"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link to="/notes" className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-foreground group-hover:text-primary">
                      {note.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-text-secondary">
                      {note.content.trim() || 'Empty note'}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => onTogglePin(note.id)}
                    aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                    className={cn(
                      'rounded-md p-1 transition-colors',
                      note.pinned
                        ? 'text-primary'
                        : 'text-muted-foreground opacity-70 hover:text-foreground',
                    )}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-text-muted">
                  <span>{formatRelativeTime(note.updatedAt)}</span>
                  {note.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-muted px-1.5 py-0.5 font-medium text-text-secondary"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BentoCard>
  )
}
