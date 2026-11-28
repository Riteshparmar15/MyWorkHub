import { motion } from 'framer-motion'
import { MoreHorizontal, Pin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { formatShortDate } from '@/lib/workspace-utils'
import { cn } from '@/lib/utils'
import type { Note } from '@/types'

type NoteCardProps = {
  note: Note
  selected?: boolean
  onSelect: (note: Note) => void
  onPin: (noteId: string) => void
  onDelete: (note: Note) => void
  compact?: boolean
}

export function NoteCard({
  note,
  selected = false,
  onSelect,
  onPin,
  onDelete,
  compact = false,
}: NoteCardProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className={cn(
        'rounded-2xl border bg-card p-4 shadow-card transition-colors',
        selected ? 'border-primary/40 bg-soft/30' : 'border-border hover:border-primary/25',
        compact && 'p-3',
      )}
    >
      <div className="flex items-start gap-2">
        <button type="button" onClick={() => onSelect(note)} className="min-w-0 flex-1 text-left">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-foreground">{note.title}</p>
            {note.pinned ? <Pin className="h-3.5 w-3.5 shrink-0 text-primary" /> : null}
          </div>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            {note.content || 'Empty note'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{note.category}</Badge>
            {note.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline">
                #{tag}
              </Badge>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Updated {formatShortDate(note.updatedAt)}
          </p>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Note actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onSelect(note)}>Open</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onPin(note.id)}>
              {note.pinned ? 'Unpin' : 'Pin'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => onDelete(note)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.article>
  )
}
