import { Pin, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { NOTE_CATEGORIES } from '@/lib/workspace-utils'
import type { Note, NoteCategory } from '@/types'

type NoteEditorProps = {
  note: Note
  onChange: (patch: Partial<Note>) => void
  onDelete: () => void
  onTogglePin: () => void
}

export function NoteEditor({ note, onChange, onDelete, onTogglePin }: NoteEditorProps) {
  const [title, setTitle] = useState(note.title)
  const [content, setContent] = useState(note.content)
  const [tagsInput, setTagsInput] = useState(note.tags.join(', '))

  useEffect(() => {
    setTitle(note.title)
    setContent(note.content)
    setTagsInput(note.tags.join(', '))
  }, [note.id, note.title, note.content, note.tags])

  const commitTags = () => {
    const tags = tagsInput
      .split(',')
      .map((tag) => tag.trim().replace(/^#/, ''))
      .filter(Boolean)
    onChange({ tags })
  }

  return (
    <div className="flex h-full min-h-[28rem] flex-col rounded-2xl border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Badge variant="mint">Editor</Badge>
          <span className="text-xs text-muted-foreground">Distraction-free writing</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={onTogglePin}>
            <Pin className={note.pinned ? 'text-primary' : undefined} />
            {note.pinned ? 'Pinned' : 'Pin'}
          </Button>
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>

      <div className="flex-1 space-y-4 p-4 sm:p-5">
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => onChange({ title: title.trim() || 'Untitled note' })}
          placeholder="Note title"
          className="border-0 bg-transparent px-0 text-xl font-semibold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          aria-label="Note title"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="note-category">Category</Label>
            <Select
              id="note-category"
              value={note.category}
              onChange={(event) => onChange({ category: event.target.value as NoteCategory })}
            >
              {NOTE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-tags">Tags</Label>
            <Input
              id="note-tags"
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              onBlur={commitTags}
              placeholder="ideas, ui, clients"
            />
          </div>
        </div>

        <Textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onBlur={() => onChange({ content })}
          placeholder="Start writing..."
          className="min-h-[18rem] resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          aria-label="Note content"
        />
      </div>
    </div>
  )
}
