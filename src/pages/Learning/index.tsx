import { BookOpen, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { ProgressBar } from '@/components/common/ProgressBar'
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
  LEARNING_CATEGORIES,
  LEARNING_STATUSES,
  formatShortDate,
  statusLabel,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Course, LearningCategory, LearningStatus } from '@/types'

export function LearningPage() {
  const {
    courses,
    skills,
    studySessions,
    addCourse,
    updateCourse,
    deleteCourse,
    addStudySession,
  } = useWorkspace()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [formOpen, setFormOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [deleting, setDeleting] = useState<Course | null>(null)
  const [draft, setDraft] = useState({
    title: '',
    category: 'Backend Development' as LearningCategory,
    status: 'not_started' as LearningStatus,
    progress: 0,
    startDate: todayISO(),
    targetDate: '',
    notes: '',
  })
  const [sessionDraft, setSessionDraft] = useState({
    title: '',
    courseId: '',
    minutes: 60,
    notes: '',
  })

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return courses.filter((course) => {
      if (categoryFilter !== 'all' && course.category !== categoryFilter) return false
      if (!query) return true
      return course.title.toLowerCase().includes(query) || course.notes.toLowerCase().includes(query)
    })
  }, [courses, search, categoryFilter])

  const completed = courses.filter((course) => course.status === 'completed').length
  const inProgress = courses.filter((course) => course.status === 'in_progress').length
  const avgProgress = courses.length
    ? Math.round(courses.reduce((sum, course) => sum + course.progress, 0) / courses.length)
    : 0

  const openCreate = () => {
    setEditing(null)
    setDraft({
      title: '',
      category: 'Backend Development',
      status: 'not_started',
      progress: 0,
      startDate: todayISO(),
      targetDate: '',
      notes: '',
    })
    setFormOpen(true)
  }

  const openEdit = (course: Course) => {
    setEditing(course)
    setDraft({
      title: course.title,
      category: course.category,
      status: course.status,
      progress: course.progress,
      startDate: course.startDate ?? todayISO(),
      targetDate: course.targetDate ?? '',
      notes: course.notes,
    })
    setFormOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Learning"
        description="Track skills, courses, and study sessions across your growth areas."
        badge={LIFE_DEMO_LABEL}
        actions={
          <>
            <Button variant="outline" onClick={() => setSessionOpen(true)}>
              Log session
            </Button>
            <Button onClick={openCreate}>
              <Plus /> New course
            </Button>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">In progress</p>
          <p className="mt-2 text-3xl font-semibold">{inProgress}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Completed courses</p>
          <p className="mt-2 text-3xl font-semibold">{completed}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">Avg progress</p>
          <p className="mt-2 text-3xl font-semibold">{avgProgress}%</p>
        </div>
      </section>

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search courses...">
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="w-auto min-w-44"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {LEARNING_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses found"
              description="Add a course to start tracking your learning path."
              action={
                <Button onClick={openCreate}>
                  <Plus /> Add course
                </Button>
              }
            />
          ) : (
            filtered.map((course) => (
              <article
                key={course.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{course.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <StatusBadge label={course.category} tone="info" />
                      <StatusBadge label={statusLabel(course.status)} tone="mint" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(course)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(course)}>
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="mt-4">
                  <ProgressBar value={course.progress} showLabel />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  {formatShortDate(course.startDate)} → {formatShortDate(course.targetDate)}
                </p>
                {course.notes ? (
                  <p className="mt-2 text-sm text-muted-foreground">{course.notes}</p>
                ) : null}
              </article>
            ))
          )}
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-semibold text-foreground">Skills</h2>
            <ul className="mt-4 space-y-3">
              {skills.map((skill) => (
                <li key={skill.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{skill.name}</span>
                    <span className="text-xs text-muted-foreground">{skill.level}%</span>
                  </div>
                  <ProgressBar value={skill.level} />
                  <p className="mt-1 text-[11px] text-muted-foreground">{skill.category}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-semibold text-foreground">Study sessions</h2>
            <ul className="mt-4 space-y-2.5">
              {studySessions.map((session) => (
                <li
                  key={session.id}
                  className="rounded-xl border border-border bg-background/60 px-3 py-2.5"
                >
                  <p className="text-sm font-medium text-foreground">{session.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatShortDate(session.date)} · {session.minutes} min
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit course' : 'Add course'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="course-title">Title</Label>
              <Input
                id="course-title"
                value={draft.title}
                onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={draft.category}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      category: event.target.value as LearningCategory,
                    }))
                  }
                >
                  {LEARNING_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={draft.status}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      status: event.target.value as LearningStatus,
                    }))
                  }
                >
                  {LEARNING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replace('_', ' ')}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Progress %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.progress}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, progress: Number(event.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Start</Label>
                <Input
                  type="date"
                  value={draft.startDate}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, startDate: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Target</Label>
                <Input
                  type="date"
                  value={draft.targetDate}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, targetDate: event.target.value }))
                  }
                />
              </div>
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
                if (!draft.title.trim()) {
                  toast.error('Course title is required')
                  return
                }
                const payload = {
                  title: draft.title,
                  category: draft.category,
                  status: draft.status,
                  progress: Math.max(0, Math.min(100, draft.progress)),
                  startDate: draft.startDate || null,
                  targetDate: draft.targetDate || null,
                  notes: draft.notes,
                }
                if (editing) {
                  updateCourse(editing.id, payload)
                  toast.success('Course updated')
                } else {
                  addCourse(payload)
                  toast.success('Course added')
                }
                setFormOpen(false)
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log study session</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={sessionDraft.title}
                onChange={(event) =>
                  setSessionDraft((prev) => ({ ...prev, title: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Course</Label>
                <Select
                  value={sessionDraft.courseId}
                  onChange={(event) =>
                    setSessionDraft((prev) => ({ ...prev, courseId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Minutes</Label>
                <Input
                  type="number"
                  min={5}
                  value={sessionDraft.minutes}
                  onChange={(event) =>
                    setSessionDraft((prev) => ({
                      ...prev,
                      minutes: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={sessionDraft.notes}
                onChange={(event) =>
                  setSessionDraft((prev) => ({ ...prev, notes: event.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSessionOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!sessionDraft.title.trim()) {
                  toast.error('Session title is required')
                  return
                }
                addStudySession({
                  title: sessionDraft.title,
                  courseId: sessionDraft.courseId || null,
                  minutes: sessionDraft.minutes,
                  date: todayISO(),
                  notes: sessionDraft.notes,
                })
                toast.success('Session logged')
                setSessionOpen(false)
                setSessionDraft({ title: '', courseId: '', minutes: 60, notes: '' })
              }}
            >
              Log session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete course?"
        description="This removes the course from your learning tracker."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return
          deleteCourse(deleting.id)
          toast.success('Course deleted')
          setDeleting(null)
        }}
      />
    </div>
  )
}
