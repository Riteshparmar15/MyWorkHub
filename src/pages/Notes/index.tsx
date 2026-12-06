import { Folder, Hash, NotebookPen, Plus, Search, Star } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { NoteCard } from '@/components/notes/NoteCard'
import { NoteEditor } from '@/components/notes/NoteEditor'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { cn } from '@/lib/utils'
import { NOTE_CATEGORIES } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Note, NoteCategory } from '@/types'

type FolderScope = 'all' | 'favourites' | NoteCategory

export function NotesPage() {
  const { notes, projects, addNote, updateNote, deleteNote, toggleNotePin, addTask } =
    useWorkspace()

  const [folderScope, setFolderScope] = useState<FolderScope>('all')
  const [tagFilter, setTagFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null)
  const [mobilePane, setMobilePane] = useState<'list' | 'editor'>('list')
  const [deletingNote, setDeletingNote] = useState<Note | null>(null)

  const handleCreateNote = useCallback(() => {
    const category: NoteCategory =
      folderScope !== 'all' && folderScope !== 'favourites' ? folderScope : 'Ideas'
    const note = addNote({
      title: 'Untitled note',
      content: '',
      category,
      tags: tagFilter !== 'all' ? [tagFilter] : [],
      pinned: folderScope === 'favourites',
      projectId: null,
    })
    setSelectedId(note.id)
    setMobilePane('editor')
    toast.success('Note created')
  }, [addNote, folderScope, tagFilter])

  useCreateQueryFlag(handleCreateNote)

  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes) {
      for (const tag of note.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [notes])

  const folderCounts = useMemo(() => {
    const map = new Map<NoteCategory, number>()
    for (const cat of NOTE_CATEGORIES) map.set(cat, 0)
    for (const note of notes) {
      map.set(note.category, (map.get(note.category) ?? 0) + 1)
    }
    return map
  }, [notes])

  const favouritesCount = useMemo(() => notes.filter((n) => n.pinned).length, [notes])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return notes
      .filter((note) => {
        if (folderScope === 'favourites' && !note.pinned) return false
        if (
          folderScope !== 'all' &&
          folderScope !== 'favourites' &&
          note.category !== folderScope
        ) {
          return false
        }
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
  }, [notes, folderScope, tagFilter, search])

  const selectedNote = filtered.find((note) => note.id === selectedId) ?? filtered[0] ?? null

  useEffect(() => {
    if (selectedNote && selectedId !== selectedNote.id) {
      setSelectedId(selectedNote.id)
    }
    if (!selectedNote && selectedId) {
      setSelectedId(null)
    }
  }, [selectedNote, selectedId])

  const handleConvertToTask = (note: Note) => {
    addTask({
      title: note.title || 'Untitled note',
      description: note.content,
      priority: 'medium',
      status: 'todo',
      category: 'Personal',
      projectId: note.projectId ?? null,
      dueDate: null,
      startDate: null,
      myDay: false,
    })
    toast.success('Task created from note', { description: note.title })
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Notes"
        description="Organize ideas, meeting notes, and references in a calm writing workspace."
        badge={`${notes.length} notes`}
        actions={
          <Button type="button" variant="mint" size="sm" onClick={handleCreateNote}>
            <Plus className="h-4 w-4" /> New note
          </Button>
        }
      />

      {/* Adaptive 3-area layout: 1) Folder/Tag sidebar (xl+), 2) Searchable list, 3) Editor */}
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[220px_320px_minmax(0,1fr)]">
        {/* Area 1: Folder & tag sidebar (desktop xl+) */}
        <aside
          className="hidden space-y-4 rounded-lg border border-border bg-card p-3 shadow-card xl:block"
          aria-label="Folders and tags"
        >
          <div>
            <p className="text-label mb-2 px-2">Library</p>
            <ul className="space-y-0.5">
              <li>
                <button
                  type="button"
                  onClick={() => setFolderScope('all')}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-ui',
                    folderScope === 'all'
                      ? 'bg-nav-active text-foreground'
                      : 'text-text-secondary hover:bg-hover hover:text-foreground',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <NotebookPen className="h-3.5 w-3.5" /> All notes
                  </span>
                  <span className="text-meta">{notes.length}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setFolderScope('favourites')}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-ui',
                    folderScope === 'favourites'
                      ? 'bg-nav-active text-foreground'
                      : 'text-text-secondary hover:bg-hover hover:text-foreground',
                  )}
                >
                  <span className="flex items-center gap-2">
                    <Star className="h-3.5 w-3.5" /> Favourites
                  </span>
                  <span className="text-meta">{favouritesCount}</span>
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-label mb-2 px-2">Folders</p>
            <ul className="space-y-0.5">
              {NOTE_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => setFolderScope(category)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-ui',
                      folderScope === category
                        ? 'bg-nav-active text-foreground'
                        : 'text-text-secondary hover:bg-hover hover:text-foreground',
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Folder className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{category}</span>
                    </span>
                    <span className="text-meta">{folderCounts.get(category) ?? 0}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="text-label">Tags</p>
              {tagFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setTagFilter('all')}
                  className="text-[11px] text-brand-blue hover:underline"
                >
                  Clear
                </button>
              ) : null}
            </div>
            {allTags.length === 0 ? (
              <p className="px-2 text-meta">No tags yet</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 px-1">
                {allTags.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter(tagFilter === tag ? 'all' : tag)}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-ui',
                      tagFilter === tag
                        ? 'border-brand-blue/40 bg-soft text-foreground'
                        : 'border-border bg-surface-secondary text-text-secondary hover:bg-hover',
                    )}
                  >
                    <Hash className="h-2.5 w-2.5" />
                    {tag}
                    <span className="text-text-muted">({count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Area 2: Searchable note list */}
        <section
          className={cn(
            'flex flex-col gap-3',
            mobilePane === 'editor' && 'hidden lg:flex',
          )}
          aria-label="Notes list"
        >
          <div className="space-y-2 rounded-lg border border-border bg-card p-3 shadow-card">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notes..."
                className="h-9 pl-9"
                aria-label="Search notes"
              />
            </div>

            <div className="grid grid-cols-2 items-center gap-2 xl:hidden">
              <Select
                value={folderScope}
                onChange={(event) => setFolderScope(event.target.value as FolderScope)}
                aria-label="Filter by folder"
                className="h-9 w-full text-xs"
              >
                <option value="all">All notes ({notes.length})</option>
                <option value="favourites">Favourites ({favouritesCount})</option>
                {NOTE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category} ({folderCounts.get(category) ?? 0})
                  </option>
                ))}
              </Select>
              <Select
                value={tagFilter}
                onChange={(event) => setTagFilter(event.target.value)}
                aria-label="Filter by tag"
                className="h-9 w-full text-xs"
              >
                <option value="all">All tags</option>
                {allTags.map(([tag]) => (
                  <option key={tag} value={tag}>
                    #{tag}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="No matching notes"
              description="Create a new note or clear your folder/tag filters."
              action={
                <Button size="sm" onClick={handleCreateNote}>
                  <Plus className="h-4 w-4" /> Create note
                </Button>
              }
            />
          ) : (
            <div className="space-y-2 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto lg:pr-1">
              {filtered.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  selected={selectedNote?.id === note.id}
                  compact
                  onSelect={(item) => {
                    setSelectedId(item.id)
                    setMobilePane('editor')
                  }}
                  onPin={(id) => {
                    toggleNotePin(id)
                    toast.message('Favourite updated')
                  }}
                  onDelete={setDeletingNote}
                />
              ))}
            </div>
          )}
        </section>

        {/* Area 3: Note editor */}
        <section
          className={cn(
            'min-w-0',
            mobilePane === 'list' && 'hidden lg:block',
          )}
          aria-label="Note editor"
        >
          {selectedNote ? (
            <NoteEditor
              note={selectedNote}
              projects={projects}
              onChange={(noteId, patch) => updateNote(noteId, patch)}
              onTogglePin={() => {
                toggleNotePin(selectedNote.id)
                toast.message(
                  selectedNote.pinned ? 'Removed from favourites' : 'Added to favourites',
                )
              }}
              onConvertToTask={handleConvertToTask}
              onDelete={() => setDeletingNote(selectedNote)}
              onBackMobile={() => setMobilePane('list')}
            />
          ) : (
            <EmptyState
              icon={NotebookPen}
              title="Select or create a note"
              description="Choose a note from the list or create a new one to start writing."
              className="min-h-[30rem]"
              action={
                <Button onClick={handleCreateNote}>
                  <Plus className="h-4 w-4" /> New note
                </Button>
              }
            />
          )}
        </section>
      </div>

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
            setMobilePane('list')
          }
          toast.success('Note deleted')
          setDeletingNote(null)
        }}
      />
    </div>
  )
}
