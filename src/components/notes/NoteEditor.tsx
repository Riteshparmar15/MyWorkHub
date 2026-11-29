import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckSquare,
  Eye,
  Loader2,
  PenLine,
  Star,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MarkdownPreview } from '@/components/notes/MarkdownPreview'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { NOTE_CATEGORIES, formatDisplayDate } from '@/lib/workspace-utils'
import { cn } from '@/lib/utils'
import type { Note, NoteCategory, Project } from '@/types'

type SaveState = 'saved' | 'saving' | 'error'

type NoteEditorProps = {
  note: Note
  projects: Project[]
  onChange: (noteId: string, patch: Partial<Note>) => void
  onDelete: () => void
  onTogglePin: () => void
  onConvertToTask: (note: Note) => void
  onBackMobile?: () => void
}

function parseTags(raw: string) {
  return raw
    .split(',')
    .map((tag) => tag.trim().replace(/^#/, ''))
    .filter(Boolean)
}

export function NoteEditor({
  note,
  projects,
  onChange,
  onDelete,
  onTogglePin,
  onConvertToTask,
  onBackMobile,
}: NoteEditorProps) {
  const [title, setTitle] = useState(note.title)
  const [content, setContent] = useState(note.content)
  const [tagsInput, setTagsInput] = useState(note.tags.join(', '))
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const [saveState, setSaveState] = useState<SaveState>('saved')

  const timerRef = useRef<number | null>(null)
  const pendingRef = useRef<{ noteId: string; patch: Partial<Note> } | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const flushPending = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const pending = pendingRef.current
    if (!pending) return
    pendingRef.current = null
    try {
      onChangeRef.current(pending.noteId, pending.patch)
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }, [])

  // Flush any pending save before switching to a different note
  const prevNoteIdRef = useRef(note.id)
  if (prevNoteIdRef.current !== note.id) {
    flushPending()
    prevNoteIdRef.current = note.id
  }

  useEffect(() => {
    setTitle(note.title)
    setContent(note.content)
    setTagsInput(note.tags.join(', '))
    setSaveState('saved')
  }, [note.id])

  useEffect(() => {
    return () => {
      flushPending()
    }
  }, [flushPending])

  const scheduleSave = (patch: Partial<Note>) => {
    setSaveState('saving')
    const prevPatch = pendingRef.current?.noteId === note.id ? pendingRef.current.patch : {}
    pendingRef.current = {
      noteId: note.id,
      patch: { ...prevPatch, ...patch },
    }
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      flushPending()
    }, 400)
  }

  return (
    <div className="flex h-full min-h-[30rem] flex-col rounded-lg border border-border bg-card shadow-card">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          {onBackMobile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                flushPending()
                onBackMobile()
              }}
              className="lg:hidden"
              aria-label="Back to notes list"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          ) : null}

          <div className="flex rounded-md border border-border bg-surface-secondary p-0.5">
            <Button
              type="button"
              size="sm"
              variant={mode === 'write' ? 'soft' : 'ghost'}
              onClick={() => setMode('write')}
              className="h-7 px-2.5 text-xs"
            >
              <PenLine className="h-3.5 w-3.5" /> Write
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === 'preview' ? 'soft' : 'ghost'}
              onClick={() => setMode('preview')}
              className="h-7 px-2.5 text-xs"
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </Button>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1 text-[11px]',
              saveState === 'error' ? 'text-danger' : 'text-text-secondary',
            )}
            aria-live="polite"
          >
            {saveState === 'saving' ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Saving...
              </>
            ) : saveState === 'error' ? (
              <>
                <AlertCircle className="h-3 w-3" /> Save failed
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-brand-teal" /> Saved
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              flushPending()
              onTogglePin()
            }}
            aria-label={note.pinned ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Star
              className={cn(
                'h-4 w-4',
                note.pinned ? 'fill-warning text-warning' : 'text-muted-foreground',
              )}
            />
            <span className="hidden sm:inline">{note.pinned ? 'Favourite' : 'Star'}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              flushPending()
              onConvertToTask(note)
            }}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">To task</span>
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="icon-sm"
            onClick={onDelete}
            aria-label="Delete note"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Metadata & Writing area */}
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <Input
          value={title}
          onChange={(event) => {
            const nextTitle = event.target.value
            setTitle(nextTitle)
            scheduleSave({ title: nextTitle.trim() || 'Untitled note' })
          }}
          onBlur={flushPending}
          placeholder="Untitled note"
          className="h-auto border-0 bg-transparent px-0 py-0 text-xl font-semibold tracking-tight shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          aria-label="Note title"
        />

        <div className="grid gap-2.5 border-y border-border py-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="note-folder" className="text-label">
              Folder
            </label>
            <Select
              id="note-folder"
              value={note.category}
              onChange={(event) =>
                onChange(note.id, { category: event.target.value as NoteCategory })
              }
              className="h-9 text-xs"
            >
              {NOTE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label htmlFor="note-project" className="text-label">
              Project
            </label>
            <Select
              id="note-project"
              value={note.projectId ?? ''}
              onChange={(event) =>
                onChange(note.id, { projectId: event.target.value || null })
              }
              className="h-9 text-xs"
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label htmlFor="note-tags" className="text-label">
              Tags
            </label>
            <Input
              id="note-tags"
              value={tagsInput}
              onChange={(event) => {
                const nextRaw = event.target.value
                setTagsInput(nextRaw)
                scheduleSave({ tags: parseTags(nextRaw) })
              }}
              onBlur={flushPending}
              placeholder="ideas, ui, clients"
              className="h-9 text-xs"
            />
          </div>
        </div>

        {mode === 'write' ? (
          <Textarea
            value={content}
            onChange={(event) => {
              const nextContent = event.target.value
              setContent(nextContent)
              scheduleSave({ content: nextContent })
            }}
            onBlur={flushPending}
            placeholder="Write in plain text or Markdown (# Heading, **bold**, - list)..."
            className="min-h-[20rem] flex-1 resize-none border-0 bg-transparent px-0 py-0 text-sm leading-relaxed shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            aria-label="Note content"
          />
        ) : (
          <div className="min-h-[20rem] flex-1 overflow-y-auto py-1">
            <MarkdownPreview content={content} />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-meta">
          <span>Created {formatDisplayDate(note.createdAt)}</span>
          <span>Updated {formatDisplayDate(note.updatedAt)}</span>
        </div>
      </div>
    </div>
  )
}
