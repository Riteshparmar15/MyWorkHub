import { NotebookPen, Pin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { formatRelativeTime } from '@/lib/dashboard-utils'
import type { Note } from '@/types'

type QuickNotesProps = {
  notes: Note[]
}

export function QuickNotes({ notes }: QuickNotesProps) {
  const recent = [...notes]
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return b.updatedAt.localeCompare(a.updatedAt)
    })
    .slice(0, 4)

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Recently edited notes</h2>
          <p className="mt-0.5 text-meta">Pinned thoughts and recent captures</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/notes">All notes</Link>
        </Button>
      </div>

      {recent.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No notes yet"
          description="Capture ideas, meeting notes, and references in Notes."
          className="py-8"
          action={
            <Button asChild size="sm">
              <Link to="/notes?create=1">New note</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2">
          {recent.map((note) => (
            <li key={note.id}>
              <Link
                to="/notes"
                className="block rounded-md border border-border bg-surface-secondary/60 p-3 transition-ui hover:bg-hover"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="truncate text-[13px] font-medium text-foreground">{note.title}</p>
                  {note.pinned ? (
                    <Pin className="h-3.5 w-3.5 shrink-0 text-brand-blue" aria-label="Pinned" />
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-meta">
                  {note.content.trim() || 'Empty note'}
                </p>
                <p className="mt-1.5 text-[11px] text-text-muted">
                  {note.category} · {formatRelativeTime(note.updatedAt)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
