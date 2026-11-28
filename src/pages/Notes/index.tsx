import { LayoutGrid, List, NotebookPen, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { NoteCard } from '@/components/notes/NoteCard'
import { NoteEditor } from '@/components/notes/NoteEditor'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { NOTE_CATEGORIES } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Note } from '@/types'

type ViewMode = 'grid' | 'list'

export function NotesPage() {
  const { notes, addNote, updateNote, deleteNote, toggleNotePin } = useWorkspace()
  const [view, setView] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null)
  const [deletingNote, setDeletingNote] = useState<Note | null>(null)

  const createFromQuery = useCallback(() => {
    const note = addNote({
      title: 'New note',
      content: '',
      category: 'Ideas',
      tags: [],
      pinned: false,
    })
    setSelectedId(note.id)
    toast.success('Note created')
  }, [addNote])

  useCreateQueryFlag(createFromQuery)

  const allTags = useMemo(() => {
    const tags = new Set<string>()
    notes.forEach((note) => note.tags.forEach((tag) => tags.add(tag)))
    return Array.from(tags).sort()
  }, [notes])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return notes
      .filter((note) => {
        if (categoryFilter !== 'all' && note.category !== categoryFilter) return false
        if (tagFilter !== 'all' && !note.tags.includes(tagFilter)) return false
        if (!query) return true
        return (
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query) ||
          note.tags.some((tag) => tag.toLowerCase().includes(query))
        )
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
        return b.updatedAt.localeCompare(a.updatedAt)
      })
  }, [notes, search, categoryFilter, tagFilter])

  const selectedNote = filtered.find((note) => note.id === selectedId) ?? filtered[0] ?? null

  useEffect(() => {
    if (selectedNote && selectedId !== selectedNote.id) {
      setSelectedId(selectedNote.id)
    }
    if (!selectedNote && selectedId) {
      setSelectedId(null)
    }
  }, [selectedNote, selectedId])

  const recentlyUpdated = [...notes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4)

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Notes"
        description="Capture ideas, references, and thinking in a clean editor."
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <>
            <div className="flex rounded-xl border border-border bg-card p-1">
              <Button
                variant={view === 'grid' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('grid')}
              >
                <LayoutGrid /> Grid
              </Button>
              <Button
                variant={view === 'list' ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setView('list')}
              >
                <List /> List
              </Button>
            </div>
            <Button
              onClick={() => {
                const note = addNote({
                  title: 'New note',
                  content: '',
                  category: 'Ideas',
                  tags: [],
                  pinned: false,
                })
                setSelectedId(note.id)
                toast.success('Note created')
              }}
            >
              <Plus /> New note
            </Button>
          </>
        }
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search notes...">
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-auto min-w-36"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {NOTE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <Select
          value={tagFilter}
          onChange={(event) => setTagFilter(event.target.value)}
          className="w-auto min-w-36"
          aria-label="Filter by tag"
        >
          <option value="all">All tags</option>
          {allTags.map((tag) => (
            <option key={tag} value={tag}>
              #{tag}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="No notes found"
          description="Create a note or clear filters to see your writing again."
          action={
            <Button
              onClick={() => {
                const note = addNote({
                  title: 'New note',
                  content: '',
                  category: 'Ideas',
                  tags: [],
                  pinned: false,
                })
                setSelectedId(note.id)
              }}
            >
              <Plus /> Create note
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1.05fr_1.2fr]">
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Recently updated
              </p>
              <div className="flex flex-wrap gap-2">
                {recentlyUpdated.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground transition-colors hover:border-primary/30 hover:bg-soft/40"
                  >
                    {note.title}
                  </button>
                ))}
              </div>
            </section>

            <div
              className={
                view === 'grid'
                  ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2'
                  : 'space-y-2.5'
              }
            >
              {filtered.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  selected={selectedNote?.id === note.id}
                  compact={view === 'list'}
                  onSelect={(item) => setSelectedId(item.id)}
                  onPin={(id) => {
                    toggleNotePin(id)
                    toast.message('Pin updated')
                  }}
                  onDelete={setDeletingNote}
                />
              ))}
            </div>
          </div>

          <div>
            {selectedNote ? (
              <NoteEditor
                note={selectedNote}
                onChange={(patch) => {
                  updateNote(selectedNote.id, patch)
                }}
                onTogglePin={() => {
                  toggleNotePin(selectedNote.id)
                  toast.message(selectedNote.pinned ? 'Unpinned' : 'Pinned')
                }}
                onDelete={() => setDeletingNote(selectedNote)}
              />
            ) : null}
          </div>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(deletingNote)}
        onOpenChange={(open) => !open && setDeletingNote(null)}
        title="Delete note?"
        description="This permanently removes the note from your workspace."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingNote) return
          deleteNote(deletingNote.id)
          if (selectedId === deletingNote.id) {
            setSelectedId(null)
          }
          toast.success('Note deleted')
          setDeletingNote(null)
        }}
      />
    </div>
  )
}
