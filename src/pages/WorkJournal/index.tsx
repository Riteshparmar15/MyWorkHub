import { Calendar, Plus, ScrollText, Sparkles } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { addDays, startOfWeek, toDateKey } from '@/lib/calendar-utils'
import {
  JOURNAL_CATEGORIES,
  formatDisplayDate,
  getProjectName,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { JournalCategory, JournalEntry } from '@/types'

type JournalTab = 'timeline' | 'weekly' | 'monthly'

export function WorkJournalPage() {
  const {
    journalEntries,
    projects,
    tasks,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
  } = useWorkspace()

  const [tab, setTab] = useState<JournalTab>('timeline')
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [formOpen, setFormOpen] = useState(false)
  const [isSuggestionDraft, setIsSuggestionDraft] = useState(false)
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
    lessonsLearned: '',
    tomorrowPriorities: '',
    notes: '',
  })

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return [...journalEntries]
      .filter((entry) => {
        if (dateFilter && entry.date !== dateFilter) return false
        if (projectFilter === 'none' && entry.projectId !== null) return false
        if (projectFilter !== 'all' && projectFilter !== 'none' && entry.projectId !== projectFilter) {
          return false
        }
        if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false
        if (!query) return true
        return (
          entry.workDescription.toLowerCase().includes(query) ||
          entry.achievements.toLowerCase().includes(query) ||
          entry.challenges.toLowerCase().includes(query) ||
          (entry.lessonsLearned ?? '').toLowerCase().includes(query) ||
          (entry.tomorrowPriorities ?? '').toLowerCase().includes(query) ||
          entry.notes.toLowerCase().includes(query)
        )
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
  }, [journalEntries, search, dateFilter, projectFilter, categoryFilter])

  const totalMinutes = filtered.reduce((sum, entry) => sum + entry.timeSpentMinutes, 0)

  // Weekly review metrics (current week Monday-Sunday)
  const weekRange = useMemo(() => {
    const start = startOfWeek(new Date())
    const end = addDays(start, 6)
    return { startKey: toDateKey(start), endKey: toDateKey(end) }
  }, [])

  const weeklyEntries = useMemo(
    () =>
      journalEntries.filter(
        (e) => e.date >= weekRange.startKey && e.date <= weekRange.endKey,
      ),
    [journalEntries, weekRange],
  )
  const weeklyMinutes = weeklyEntries.reduce((sum, e) => sum + e.timeSpentMinutes, 0)

  // Monthly summary metrics (current month YYYY-MM)
  const monthPrefix = todayISO().slice(0, 7)
  const monthlyEntries = useMemo(
    () => journalEntries.filter((e) => e.date.startsWith(monthPrefix)),
    [journalEntries, monthPrefix],
  )
  const monthlyMinutes = monthlyEntries.reduce((sum, e) => sum + e.timeSpentMinutes, 0)

  const openCreate = useCallback(() => {
    setEditing(null)
    setIsSuggestionDraft(false)
    setDraft({
      date: dateFilter || todayISO(),
      workDescription: '',
      category: 'Personal',
      projectId: projectFilter !== 'all' && projectFilter !== 'none' ? projectFilter : '',
      taskId: '',
      timeSpentMinutes: 60,
      achievements: '',
      challenges: '',
      lessonsLearned: '',
      tomorrowPriorities: '',
      notes: '',
    })
    setFormOpen(true)
  }, [dateFilter, projectFilter])

  useCreateQueryFlag(openCreate)

  const openEdit = (entry: JournalEntry) => {
    setEditing(entry)
    setIsSuggestionDraft(false)
    setDraft({
      date: entry.date,
      workDescription: entry.workDescription,
      category: entry.category,
      projectId: entry.projectId ?? '',
      taskId: entry.taskId ?? '',
      timeSpentMinutes: entry.timeSpentMinutes,
      achievements: entry.achievements,
      challenges: entry.challenges,
      lessonsLearned: entry.lessonsLearned ?? '',
      tomorrowPriorities: entry.tomorrowPriorities ?? '',
      notes: entry.notes,
    })
    setFormOpen(true)
  }

  const openSuggestedReview = (scope: 'weekly' | 'monthly') => {
    const sourceEntries = scope === 'weekly' ? weeklyEntries : monthlyEntries
    const totalMins = sourceEntries.reduce((sum, e) => sum + e.timeSpentMinutes, 0)
    const recentCompletedTasks = tasks
      .filter((t) => t.status === 'completed')
      .slice(0, 4)
      .map((t) => `- ${t.title}`)
      .join('\n')
    const achievementsList = sourceEntries
      .map((e) => e.achievements.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join('\n')

    setEditing(null)
    setIsSuggestionDraft(true)
    setDraft({
      date: todayISO(),
      workDescription: `${scope === 'weekly' ? 'Weekly review' : 'Monthly summary'} (${sourceEntries.length} logged entries)`,
      category: 'Personal',
      projectId: '',
      taskId: '',
      timeSpentMinutes: totalMins,
      achievements: achievementsList || recentCompletedTasks || '',
      challenges: sourceEntries
        .map((e) => e.challenges.trim())
        .filter(Boolean)
        .slice(0, 3)
        .join('\n'),
      lessonsLearned: '',
      tomorrowPriorities: '',
      notes: `Suggestion generated from ${sourceEntries.length} journal entries. Review and edit before saving.`,
    })
    setFormOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Work Journal"
        description="Record daily work, accomplishments, challenges, lessons learned, and next priorities."
        badge={`${filtered.length} entries · ${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex max-w-full overflow-x-auto rounded-md border border-border bg-card p-0.5">
              {(
                [
                  ['timeline', 'Timeline'],
                  ['weekly', 'Weekly review'],
                  ['monthly', 'Monthly summary'],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={tab === id ? 'soft' : 'ghost'}
                  onClick={() => setTab(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Button type="button" variant="mint" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New entry
            </Button>
          </div>
        }
      />

      {tab === 'timeline' ? (
        <>
          <FilterBar search={search} onSearchChange={setSearch} placeholder="Search journal...">
            <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <Input
                type="date"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                aria-label="Filter by date"
                className="h-9 w-full text-xs sm:w-[142px]"
              />
            </div>
            <Select
              value={projectFilter}
              onChange={(event) => setProjectFilter(event.target.value)}
              className="h-9 w-full sm:w-auto sm:min-w-[140px]"
              aria-label="Filter by project"
            >
              <option value="all">All projects</option>
              <option value="none">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
            <Select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-9 w-full sm:w-auto sm:min-w-[130px]"
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {JOURNAL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
            {dateFilter || projectFilter !== 'all' || categoryFilter !== 'all' || search ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('')
                  setDateFilter('')
                  setProjectFilter('all')
                  setCategoryFilter('all')
                }}
              >
                Clear
              </Button>
            ) : null}
          </FilterBar>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ScrollText}
              title="No journal entries"
              description="Capture today’s work log to build a searchable record over time."
              action={
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Write entry
                </Button>
              }
            />
          ) : (
            <ol className="relative space-y-4 border-l border-border pl-5 sm:pl-6">
              {filtered.map((entry) => {
                const relatedTask = tasks.find((task) => task.id === entry.taskId)
                return (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[1.6rem] top-5 h-2.5 w-2.5 rounded-full border-2 border-brand-teal bg-card sm:-left-[1.85rem]" />
                    <article className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-label">{formatDisplayDate(entry.date)}</p>
                          <h3 className="mt-1 text-[15px] font-semibold text-foreground">
                            {entry.workDescription}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-1.5">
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
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(entry)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleting(entry)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-md border border-border bg-surface-secondary/60 p-3">
                          <p className="text-label">Accomplishments</p>
                          <p className="mt-1 whitespace-pre-wrap text-body text-foreground">
                            {entry.achievements || '—'}
                          </p>
                        </div>
                        <div className="rounded-md border border-border bg-surface-secondary/60 p-3">
                          <p className="text-label">Challenges</p>
                          <p className="mt-1 whitespace-pre-wrap text-body text-foreground">
                            {entry.challenges || '—'}
                          </p>
                        </div>
                        {entry.lessonsLearned ? (
                          <div className="rounded-md border border-border bg-surface-secondary/60 p-3">
                            <p className="text-label">Lessons learned</p>
                            <p className="mt-1 whitespace-pre-wrap text-body text-foreground">
                              {entry.lessonsLearned}
                            </p>
                          </div>
                        ) : null}
                        {entry.tomorrowPriorities ? (
                          <div className="rounded-md border border-border bg-surface-secondary/60 p-3">
                            <p className="text-label">Tomorrow&apos;s priorities</p>
                            <p className="mt-1 whitespace-pre-wrap text-body text-foreground">
                              {entry.tomorrowPriorities}
                            </p>
                          </div>
                        ) : null}
                      </div>

                      {entry.notes ? (
                        <p className="mt-3 whitespace-pre-wrap text-meta">{entry.notes}</p>
                      ) : null}
                    </article>
                  </li>
                )
              })}
            </ol>
          )}
        </>
      ) : null}

      {tab === 'weekly' ? (
        <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-section-title text-foreground">Weekly review</h2>
              <p className="text-meta">
                {formatDisplayDate(weekRange.startKey)} – {formatDisplayDate(weekRange.endKey)} ·{' '}
                {weeklyEntries.length} entries · {Math.floor(weeklyMinutes / 60)}h{' '}
                {weeklyMinutes % 60}m logged
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openSuggestedReview('weekly')}
            >
              <Sparkles className="h-3.5 w-3.5" /> Draft review suggestion
            </Button>
          </div>
          {weeklyEntries.length === 0 ? (
            <p className="text-meta">No entries logged for this week yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {weeklyEntries.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-meta">{formatDisplayDate(entry.date)}</p>
                    <p className="text-[13px] font-medium text-foreground">
                      {entry.workDescription}
                    </p>
                    {entry.achievements ? (
                      <p className="mt-1 text-meta">Accomplishments: {entry.achievements}</p>
                    ) : null}
                  </div>
                  <Badge variant="outline">{entry.timeSpentMinutes} min</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {tab === 'monthly' ? (
        <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-section-title text-foreground">Monthly summary</h2>
              <p className="text-meta">
                {monthPrefix} · {monthlyEntries.length} entries · {Math.floor(monthlyMinutes / 60)}h{' '}
                {monthlyMinutes % 60}m logged
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openSuggestedReview('monthly')}
            >
              <Sparkles className="h-3.5 w-3.5" /> Draft summary suggestion
            </Button>
          </div>
          {monthlyEntries.length === 0 ? (
            <p className="text-meta">No entries logged for this month yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {monthlyEntries.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-meta">{formatDisplayDate(entry.date)}</p>
                    <p className="text-[13px] font-medium text-foreground">
                      {entry.workDescription}
                    </p>
                    {entry.lessonsLearned ? (
                      <p className="mt-1 text-meta">Lessons: {entry.lessonsLearned}</p>
                    ) : null}
                  </div>
                  <Badge variant="outline">{entry.timeSpentMinutes} min</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit journal entry' : 'New journal entry'}
            </DialogTitle>
            {isSuggestionDraft ? (
              <DialogDescription>
                Suggestion pre-filled from your stored records. Review and edit before saving.
              </DialogDescription>
            ) : null}
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="journal-date">Date</Label>
                <Input
                  id="journal-date"
                  type="date"
                  value={draft.date}
                  onChange={(event) => setDraft((prev) => ({ ...prev, date: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="journal-category">Category</Label>
                <Select
                  id="journal-category"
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

            <div className="space-y-1.5">
              <Label htmlFor="journal-work">Work completed</Label>
              <Textarea
                id="journal-work"
                value={draft.workDescription}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, workDescription: event.target.value }))
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="journal-project">Related project</Label>
                <Select
                  id="journal-project"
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
              <div className="space-y-1.5">
                <Label htmlFor="journal-task">Related task</Label>
                <Select
                  id="journal-task"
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

            <div className="space-y-1.5">
              <Label htmlFor="journal-minutes">Time spent (minutes)</Label>
              <Input
                id="journal-minutes"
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

            <div className="space-y-1.5">
              <Label htmlFor="journal-achievements">Accomplishments</Label>
              <Textarea
                id="journal-achievements"
                value={draft.achievements}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, achievements: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-challenges">Challenges</Label>
              <Textarea
                id="journal-challenges"
                value={draft.challenges}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, challenges: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-lessons">Lessons learned</Label>
              <Textarea
                id="journal-lessons"
                value={draft.lessonsLearned}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, lessonsLearned: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-tomorrow">Tomorrow&apos;s priorities</Label>
              <Textarea
                id="journal-tomorrow"
                value={draft.tomorrowPriorities}
                onChange={(event) =>
                  setDraft((prev) => ({ ...prev, tomorrowPriorities: event.target.value }))
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-notes">Additional notes</Label>
              <Textarea
                id="journal-notes"
                value={draft.notes}
                onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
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
                  lessonsLearned: draft.lessonsLearned.trim() || undefined,
                  tomorrowPriorities: draft.tomorrowPriorities.trim() || undefined,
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
