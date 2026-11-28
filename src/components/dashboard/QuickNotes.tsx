import { motion } from 'framer-motion'
import { Pin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { QuickNote } from '@/types'

type QuickNotesProps = {
  notes: QuickNote[]
}

export function QuickNotes({ notes }: QuickNotesProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.18 }}
      className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium text-foreground">Quick notes</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Pinned thoughts and recent captures</p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/notes">All notes</Link>
        </Button>
      </div>

      <ul className="space-y-2.5">
        {notes.map((note, index) => (
          <motion.li
            key={note.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * index, duration: 0.2 }}
            className="rounded-md border border-border bg-surface-secondary/60 p-3 transition-ui hover:bg-hover"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-foreground">{note.title}</p>
              {note.pinned ? <Pin className="h-3.5 w-3.5 shrink-0 text-primary" /> : null}
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {note.preview}
            </p>
            <p className="mt-2 text-[11px] text-muted-foreground">{note.updatedLabel}</p>
          </motion.li>
        ))}
      </ul>
    </motion.section>
  )
}
