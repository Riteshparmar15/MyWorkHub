import { Plus, ScrollText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LIFE_DEMO_LABEL } from '@/data/life'
import {
  JOURNAL_CATEGORIES,
  formatDisplayDate,
  getProjectName,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { JournalCategory, JournalEntry } from '@/types'

export function WorkJournalPage() {
  const {
    journalEntries,
    projects,
    tasks,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
  } = useWorkspace()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<JournalEntry | null>(null)
  const [deleting, setDeleting] = useState<JournalEntry | null>(null)
  const [draft, setDraft] = useState({
    date: todayISO(),
    workDescription: '',
    category: 'Personal' as JournalCategory,
    projectId: '',
    taskId: '',
    timeSpentMinutes: 60,
    achievements: '',
    challenges: '',
    notes: '',
  })

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...journalEntries]
      .filter((entry) => {
        if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false
        if (!query) return true
        return (
          entry.workDescription.toLowerCase().includes(query) ||
          entry.achievements.toLowerCase().includes(query) ||
          entry.challenges.toLowerCase().includes(query) ||
          entry.notes.toLowerCase().includes(query)
        )
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [journalEntries, search, categoryFilter])

  const totalMinutes = filtered.reduce((sum, entry) => sum + entry.timeSpentMinutes, 0)

  const openCreate = () => {
    setEditing(null)
    setDraft({
      date: todayISO(),
      workDescription: '',
      category: 'Personal',
      projectId: '',
      taskId: '',
      timeSpentMinutes: 60,
      achievements: '',
      challenges: '',
      notes: '',
    })
    setFormOpen(true)
  }

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry)
    setDraft({
      date: entry.date,
      workDescription: entry.workDescription,
      category: entry.category,
      projectId: entry.projectId ?? '',
      taskId: entry.taskId ?? '',
      timeSpentMinutes: entry.timeSpentMinutes,
      achievements: entry.achievements,
      challenges: entry.challenges,
      notes: entry.notes,
    })
    setFormOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Work Journal"
        description="Log daily work, achievements, challenges, and reflections in a timeline."
        badge={LIFE_DEMO_LABEL}
        actions={
          <Button onClick={openCreate}>
            <Plus /> New entry
          </Button>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Entries shown</p>
          <p className="mt-2 text-3xl font-semibold text-foreground">{filtered.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Time logged</p>
          <p className="mt-2 text-3xl font-semibold text-foreground">
            {Math.round(totalMinutes / 60)}h {totalMinutes % 60}m
          </p>
        </div>
      </section>

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search journal...">
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-auto min-w-36"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {JOURNAL_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No journal entries"
          description="Capture today’s work log to build a useful memory over time."
          action={
            <Button onClick={openCreate}>
              <Plus /> Write entry
            </Button>
          }
        />
      ) : (
        <ol className="relative space-y-4 border-l border-border pl-6">
          {filtered.map((entry) => {
            const relatedTask = tasks.find((task) => task.id === entry.taskId)
            return (
              <li key={entry.id} className="relative">
                <span className="absolute -left-[1.91rem] top-5 h-3 w-3 rounded-full border-2 border-primary bg-card" />
                <article className="rounded-2xl border border-border bg-card p-5 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        {formatDisplayDate(entry.date)}
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-foreground">
                        {entry.workDescription}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <StatusBadge label={entry.category} tone="mint" />
                        <Badge variant="outline">{entry.timeSpentMinutes} min</Badge>
                        {entry.projectId ? (
                          <Badge variant="secondary">
                            {getProjectName(projects, entry.projectId)}
                          </Badge>
                        ) : null}
                        {relatedTask ? <Badge variant="outline">{relatedTask.title}</Badge> : null}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openEdit(entry)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(entry)}>
                        Delete
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-background/60 p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Achievements
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                        {entry.achievements || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background/60 p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                        Challenges
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                        {entry.challenges || '—'}
                      </p>
                    </div>
                  </div>
                  {entry.notes ? (
                    <p className="mt-3 text-sm text-muted-foreground">{entry.notes}</p>
                  ) : null}
                </article>
              </li>
            )
          })}
        </ol>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit journal entry' : 'New journal entry'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft((prev) => ({ ...prev, date: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={draft.category}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      category: event.target.value as JournalCategory,
                    }))
                  }
                >
                  {JOURNAL_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Work description</Label>
              <Textarea
                value={draft.workDescription}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, workDescription: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Related project</Label>
                <Select
                  value={draft.projectId}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, projectId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Related task</Label>
                <Select
                  value={draft.taskId}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, taskId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {tasks
                    .filter((task) => task.status !== 'archived')
                    .map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Time spent (minutes)</Label>
              <Input
                type="number"
                min={5}
                value={draft.timeSpentMinutes}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    timeSpentMinutes: Number(event.target.value) || 0,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Key achievements</Label>
              <Textarea
                value={draft.achievements}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, achievements: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Challenges</Label>
              <Textarea
                value={draft.challenges}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, challenges: event.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={draft.notes}
                onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!draft.workDescription.trim()) {
                  toast.error('Work description is required')
                  return
                }
                const payload = {
                  date: draft.date,
                  workDescription: draft.workDescription,
                  category: draft.category,
                  projectId: draft.projectId || null,
                  taskId: draft.taskId || null,
                  timeSpentMinutes: draft.timeSpentMinutes,
                  achievements: draft.achievements,
                  challenges: draft.challenges,
                  notes: draft.notes,
                }
                if (editing) {
                  updateJournalEntry(editing.id, payload)
                  toast.success('Entry updated')
                } else {
                  addJournalEntry(payload)
                  toast.success('Entry added')
                }
                setFormOpen(false)
              }}
            >
              Save entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete journal entry?"
        description="This permanently removes the entry from your timeline."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return
          deleteJournalEntry(deleting.id)
          toast.success('Entry deleted')
          setDeleting(null)
        }}
      />
    </div>
  )
}
