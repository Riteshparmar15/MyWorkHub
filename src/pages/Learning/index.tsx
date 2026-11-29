import {
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Layers,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { ProgressBar } from '@/components/common/ProgressBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import {
  LEARNING_CATEGORIES,
  LEARNING_STATUSES,
  createId,
  formatShortDate,
  statusLabel,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Course, LearningCategory, LearningStatus } from '@/types'

type LearningResource = {
  id: string
  title: string
  url: string
  category: LearningCategory
  courseId: string | null
  notes: string
  completed: boolean
  createdAt: string
}

const RESOURCES_KEY = 'myworkhub.learning.resources.v1'

function loadResources(): LearningResource[] {
  try {
    const raw = localStorage.getItem(RESOURCES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as LearningResource[]) : []
  } catch {
    return []
  }
}

export function LearningPage() {
  const {
    courses,
    skills,
    studySessions,
    goals,
    addCourse,
    updateCourse,
    deleteCourse,
    addStudySession,
  } = useWorkspace()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<LearningStatus | 'all'>('all')

  const [resources, setResources] = useState<LearningResource[]>(loadResources)

  const [formOpen, setFormOpen] = useState(false)
  const [sessionOpen, setSessionOpen] = useState(false)
  const [resourceOpen, setResourceOpen] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [deleting, setDeleting] = useState<Course | null>(null)
  const [editingResource, setEditingResource] = useState<LearningResource | null>(null)
  const [deletingResource, setDeletingResource] = useState<LearningResource | null>(null)

  const [draft, setDraft] = useState({
    title: '',
    provider: '',
    category: 'Backend Development' as LearningCategory,
    status: 'not_started' as LearningStatus,
    progress: 0,
    totalLessons: 0,
    completedLessons: 0,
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

  const [resourceDraft, setResourceDraft] = useState({
    title: '',
    url: '',
    category: 'Backend Development' as LearningCategory,
    courseId: '',
    notes: '',
  })

  useEffect(() => {
    try {
      localStorage.setItem(RESOURCES_KEY, JSON.stringify(resources))
    } catch {
      // Ignore storage quota errors
    }
  }, [resources])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return courses.filter((course) => {
      if (categoryFilter !== 'all' && course.category !== categoryFilter) return false
      if (statusFilter !== 'all' && course.status !== statusFilter) return false
      if (!query) return true
      return (
        course.title.toLowerCase().includes(query) ||
        (course.provider ?? '').toLowerCase().includes(query) ||
        course.notes.toLowerCase().includes(query)
      )
    })
  }, [courses, search, categoryFilter, statusFilter])

  const lastStudiedMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const session of studySessions) {
      if (!session.courseId) continue
      const existing = map.get(session.courseId)
      if (!existing || session.date > existing) {
        map.set(session.courseId, session.date)
      }
    }
    return map
  }, [studySessions])

  const continueCourses = useMemo(
    () => courses.filter((course) => course.status === 'in_progress'),
    [courses],
  )
  const completedCourses = useMemo(
    () => courses.filter((course) => course.status === 'completed'),
    [courses],
  )

  const avgProgress = courses.length
    ? Math.round(courses.reduce((sum, course) => sum + course.progress, 0) / courses.length)
    : 0

  const totalMinutes = studySessions.reduce((sum, session) => sum + session.minutes, 0)
  const totalHours = (totalMinutes / 60).toFixed(1)

  const learningPaths = useMemo(() => {
    const grouped = new Map<LearningCategory, Course[]>()
    for (const course of courses) {
      const list = grouped.get(course.category) ?? []
      list.push(course)
      grouped.set(course.category, list)
    }
    return Array.from(grouped.entries()).map(([category, items]) => ({
      category,
      count: items.length,
      progress: Math.round(items.reduce((sum, c) => sum + c.progress, 0) / items.length),
    }))
  }, [courses])

  const learningGoals = useMemo(
    () =>
      goals.filter(
        (goal) =>
          goal.status === 'active' &&
          /learn|study|course|read|skill|system|book/i.test(
            `${goal.title} ${goal.description}`,
          ),
      ),
    [goals],
  )

  const openCreateCourse = () => {
    setEditing(null)
    setDraft({
      title: '',
      provider: '',
      category: 'Backend Development',
      status: 'not_started',
      progress: 0,
      totalLessons: 0,
      completedLessons: 0,
      startDate: todayISO(),
      targetDate: '',
      notes: '',
    })
    setFormOpen(true)
  }

  const openEditCourse = (course: Course) => {
    setEditing(course)
    setDraft({
      title: course.title,
      provider: course.provider ?? '',
      category: course.category,
      status: course.status,
      progress: course.progress,
      totalLessons: course.totalLessons ?? 0,
      completedLessons: course.completedLessons ?? 0,
      startDate: course.startDate ?? todayISO(),
      targetDate: course.targetDate ?? '',
      notes: course.notes,
    })
    setFormOpen(true)
  }

  const openCreateResource = () => {
    setEditingResource(null)
    setResourceDraft({
      title: '',
      url: '',
      category: 'Backend Development',
      courseId: '',
      notes: '',
    })
    setResourceOpen(true)
  }

  const openEditResource = (resource: LearningResource) => {
    setEditingResource(resource)
    setResourceDraft({
      title: resource.title,
      url: resource.url,
      category: resource.category,
      courseId: resource.courseId ?? '',
      notes: resource.notes,
    })
    setResourceOpen(true)
  }

  const handleCompleteLesson = (course: Course) => {
    if (course.totalLessons && course.totalLessons > 0) {
      const nextCompleted = Math.min(course.totalLessons, (course.completedLessons ?? 0) + 1)
      const nextProgress = Math.round((nextCompleted / course.totalLessons) * 100)
      updateCourse(course.id, {
        completedLessons: nextCompleted,
        progress: nextProgress,
        status: nextProgress >= 100 ? 'completed' : 'in_progress',
      })
      toast.success(`Lesson ${nextCompleted}/${course.totalLessons} completed`)
    } else {
      const nextProgress = Math.min(100, course.progress + 10)
      updateCourse(course.id, {
        progress: nextProgress,
        status: nextProgress >= 100 ? 'completed' : 'in_progress',
      })
      toast.success(`Progress updated to ${nextProgress}%`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Learning"
        description="Track courses, learning paths, resources, and study sessions."
        badge={`${courses.length} courses`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setSessionOpen(true)}>
              Log session
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={openCreateResource}>
              <Plus className="h-4 w-4" /> Resource
            </Button>
            <Button type="button" variant="mint" size="sm" onClick={openCreateCourse}>
              <Plus className="h-4 w-4" /> New course
            </Button>
          </div>
        }
      />

      {/* Learning statistics */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <p className="text-meta">In progress</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{continueCourses.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <p className="text-meta">Completed courses</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{completedCourses.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <p className="text-meta">Average progress</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{avgProgress}%</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-card">
          <p className="text-meta">Learning hours logged</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{totalHours}h</p>
        </div>
      </section>

      {/* Continue learning */}
      {continueCourses.length > 0 ? (
        <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-section-title text-foreground">Continue learning</h2>
              <p className="mt-0.5 text-meta">Pick up where you left off</p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {continueCourses.slice(0, 3).map((course) => {
              const lastStudied = lastStudiedMap.get(course.id)
              return (
                <div
                  key={course.id}
                  className="flex flex-col justify-between gap-3 rounded-md border border-border bg-surface-secondary/60 p-3.5"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{course.title}</p>
                    <p className="mt-0.5 text-meta">
                      {course.provider ? `${course.provider} · ` : ''}
                      {lastStudied ? `Last studied ${formatShortDate(lastStudied)}` : course.category}
                    </p>
                    <div className="mt-2.5">
                      <ProgressBar value={course.progress} showLabel />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="soft"
                      onClick={() => handleCompleteLesson(course)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete lesson
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSessionDraft({
                          title: `${course.title} study`,
                          courseId: course.id,
                          minutes: 45,
                          notes: '',
                        })
                        setSessionOpen(true)
                      }}
                    >
                      <Play className="h-3.5 w-3.5" /> Log session
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ) : null}

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search courses...">
        <Select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="h-9 w-auto min-w-[160px]"
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {LEARNING_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as LearningStatus | 'all')}
          className="h-9 w-auto min-w-[135px]"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {LEARNING_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        {/* Left: Courses + Resources */}
        <div className="space-y-4">
          <section className="space-y-3">
            <h2 className="text-section-title text-foreground">Courses</h2>
            {filtered.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No courses found"
                description="Add a course or clear your filters to see your learning path."
                action={
                  <Button onClick={openCreateCourse}>
                    <Plus className="h-4 w-4" /> Add course
                  </Button>
                }
              />
            ) : (
              filtered.map((course) => {
                const lastStudied = lastStudiedMap.get(course.id)
                return (
                  <article
                    key={course.id}
                    className="rounded-lg border border-border bg-card p-5 shadow-card"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-foreground">{course.title}</h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-meta">
                          {course.provider ? <span>{course.provider}</span> : null}
                          <StatusBadge label={course.category} tone="info" />
                          <StatusBadge
                            label={statusLabel(course.status)}
                            tone={course.status === 'completed' ? 'success' : 'mint'}
                          />
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEditCourse(course)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleting(course)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <ProgressBar value={course.progress} showLabel />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta">
                      {course.totalLessons ? (
                        <span>
                          Lessons: {course.completedLessons ?? 0} / {course.totalLessons}
                        </span>
                      ) : null}
                      <span>
                        Last studied: {lastStudied ? formatShortDate(lastStudied) : 'Not logged'}
                      </span>
                      <span>
                        Target: {course.targetDate ? formatShortDate(course.targetDate) : 'None'}
                      </span>
                    </div>

                    {course.notes ? (
                      <p className="mt-2.5 text-body text-text-secondary">{course.notes}</p>
                    ) : null}
                  </article>
                )
              })
            )}
          </section>

          {/* Learning Resources */}
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-section-title text-foreground">Resources</h2>
                <p className="text-meta">Articles, docs, and videos saved for reference</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={openCreateResource}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {resources.length === 0 ? (
              <p className="rounded-md border border-dashed border-border bg-surface-secondary/60 px-4 py-6 text-center text-meta">
                No learning resources saved yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {resources.map((res) => (
                  <li key={res.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setResources((prev) =>
                            prev.map((item) =>
                              item.id === res.id
                                ? { ...item, completed: !item.completed }
                                : item,
                            ),
                          )
                        }
                        className="mt-0.5 shrink-0 text-muted-foreground hover:text-brand-teal"
                        aria-label={`Mark "${res.title}" ${res.completed ? 'incomplete' : 'completed'}`}
                      >
                        {res.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                        ) : (
                          <Circle className="h-4 w-4" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'text-[13px] font-medium text-foreground',
                            res.completed && 'line-through opacity-70',
                          )}
                        >
                          {res.title}
                        </p>
                        <p className="text-meta">{res.category}</p>
                        {res.url ? (
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-xs text-brand-blue hover:underline"
                          >
                            Open resource <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                        {res.notes ? <p className="mt-1 text-meta">{res.notes}</p> : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEditResource(res)}
                        aria-label={`Edit ${res.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => setDeletingResource(res)}
                        aria-label={`Delete ${res.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Learning paths, Study sessions, Skills, Learning goals */}
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4 w-4 text-brand-blue" />
              <h2 className="text-section-title text-foreground">Learning paths</h2>
            </div>
            {learningPaths.length === 0 ? (
              <p className="text-meta">Add courses to group progress by category.</p>
            ) : (
              <ul className="space-y-3">
                {learningPaths.map((path) => (
                  <li key={path.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-medium text-foreground">{path.category}</span>
                      <span className="text-meta">
                        {path.count} {path.count === 1 ? 'course' : 'courses'}
                      </span>
                    </div>
                    <ProgressBar value={path.progress} showLabel />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-section-title text-foreground">Completed &amp; sessions</h2>
              <Badge variant="outline">{studySessions.length} logs</Badge>
            </div>
            {studySessions.length === 0 ? (
              <p className="text-meta">Log a study session to track your hours.</p>
            ) : (
              <ul className="space-y-2">
                {studySessions.slice(0, 6).map((session) => (
                  <li
                    key={session.id}
                    className="rounded-md border border-border bg-surface-secondary/60 px-3 py-2.5"
                  >
                    <p className="text-[13px] font-medium text-foreground">{session.title}</p>
                    <p className="mt-0.5 text-meta">
                      {formatShortDate(session.date)} · {session.minutes} min
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-section-title text-foreground">Skills</h2>
            <ul className="mt-3 space-y-3">
              {skills.map((skill) => (
                <li key={skill.id}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
                    <span className="font-medium text-foreground">{skill.name}</span>
                    <span className="text-meta">{skill.level}%</span>
                  </div>
                  <ProgressBar value={skill.level} />
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-brand-teal" />
                <h2 className="text-section-title text-foreground">Learning goals</h2>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/goals?create=1">Set goal</Link>
              </Button>
            </div>
            {learningGoals.length === 0 ? (
              <p className="text-meta">No active learning goals yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {learningGoals.slice(0, 3).map((goal) => (
                  <li key={goal.id} className="space-y-1.5">
                    <p className="text-[13px] font-medium text-foreground">{goal.title}</p>
                    <ProgressBar value={goal.progress} showLabel />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Course Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit course' : 'Add course'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-title">Title</Label>
                <Input
                  id="course-title"
                  value={draft.title}
                  onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-provider">Provider (optional)</Label>
                <Input
                  id="course-provider"
                  value={draft.provider}
                  placeholder="e.g. Udemy, Coursera"
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, provider: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-category">Category</Label>
                <Select
                  id="course-category"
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
              <div className="space-y-1.5">
                <Label htmlFor="course-status">Status</Label>
                <Select
                  id="course-status"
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
                      {statusLabel(status)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="course-progress">Progress %</Label>
                <Input
                  id="course-progress"
                  type="number"
                  min={0}
                  max={100}
                  value={draft.progress}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, progress: Number(event.target.value) || 0 }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-completed-lessons">Completed lessons</Label>
                <Input
                  id="course-completed-lessons"
                  type="number"
                  min={0}
                  value={draft.completedLessons}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      completedLessons: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-total-lessons">Total lessons</Label>
                <Input
                  id="course-total-lessons"
                  type="number"
                  min={0}
                  value={draft.totalLessons}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      totalLessons: Number(event.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="course-start">Start date</Label>
                <Input
                  id="course-start"
                  type="date"
                  value={draft.startDate}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, startDate: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="course-target">Target date</Label>
                <Input
                  id="course-target"
                  type="date"
                  value={draft.targetDate}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, targetDate: event.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="course-notes">Learning notes</Label>
              <Textarea
                id="course-notes"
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
                if (!draft.title.trim()) {
                  toast.error('Course title is required')
                  return
                }
                const computedProgress =
                  draft.totalLessons > 0
                    ? Math.min(100, Math.round((draft.completedLessons / draft.totalLessons) * 100))
                    : Math.max(0, Math.min(100, draft.progress))

                const payload = {
                  title: draft.title,
                  provider: draft.provider.trim() || undefined,
                  category: draft.category,
                  status: draft.status,
                  progress: computedProgress,
                  totalLessons: draft.totalLessons > 0 ? draft.totalLessons : undefined,
                  completedLessons:
                    draft.totalLessons > 0 ? draft.completedLessons : undefined,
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

      {/* Study Session Dialog */}
      <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log study session</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="session-title">Title</Label>
              <Input
                id="session-title"
                value={sessionDraft.title}
                onChange={(event) =>
                  setSessionDraft((prev) => ({ ...prev, title: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="session-course">Course</Label>
                <Select
                  id="session-course"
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
              <div className="space-y-1.5">
                <Label htmlFor="session-minutes">Minutes</Label>
                <Input
                  id="session-minutes"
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
            <div className="space-y-1.5">
              <Label htmlFor="session-notes">Notes</Label>
              <Textarea
                id="session-notes"
                value={sessionDraft.notes}
                onChange={(event) =>
                  setSessionDraft((prev) => ({ ...prev, notes: event.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSessionOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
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

      {/* Resource Dialog */}
      <Dialog open={resourceOpen} onOpenChange={setResourceOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingResource ? 'Edit resource' : 'Add learning resource'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="res-title">Title</Label>
              <Input
                id="res-title"
                value={resourceDraft.title}
                onChange={(event) =>
                  setResourceDraft((prev) => ({ ...prev, title: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-url">URL (optional)</Label>
              <Input
                id="res-url"
                value={resourceDraft.url}
                placeholder="https://"
                onChange={(event) =>
                  setResourceDraft((prev) => ({ ...prev, url: event.target.value }))
                }
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="res-category">Category</Label>
                <Select
                  id="res-category"
                  value={resourceDraft.category}
                  onChange={(event) =>
                    setResourceDraft((prev) => ({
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
              <div className="space-y-1.5">
                <Label htmlFor="res-course">Related course</Label>
                <Select
                  id="res-course"
                  value={resourceDraft.courseId}
                  onChange={(event) =>
                    setResourceDraft((prev) => ({ ...prev, courseId: event.target.value }))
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
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-notes">Notes</Label>
              <Textarea
                id="res-notes"
                value={resourceDraft.notes}
                onChange={(event) =>
                  setResourceDraft((prev) => ({ ...prev, notes: event.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setResourceOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!resourceDraft.title.trim()) {
                  toast.error('Resource title is required')
                  return
                }
                if (editingResource) {
                  setResources((prev) =>
                    prev.map((item) =>
                      item.id === editingResource.id
                        ? {
                            ...item,
                            title: resourceDraft.title.trim(),
                            url: resourceDraft.url.trim(),
                            category: resourceDraft.category,
                            courseId: resourceDraft.courseId || null,
                            notes: resourceDraft.notes.trim(),
                          }
                        : item,
                    ),
                  )
                  toast.success('Resource updated')
                } else {
                  setResources((prev) => [
                    {
                      id: createId('res'),
                      title: resourceDraft.title.trim(),
                      url: resourceDraft.url.trim(),
                      category: resourceDraft.category,
                      courseId: resourceDraft.courseId || null,
                      notes: resourceDraft.notes.trim(),
                      completed: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev,
                  ])
                  toast.success('Resource added')
                }
                setResourceOpen(false)
              }}
            >
              Save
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

      <ConfirmationDialog
        open={Boolean(deletingResource)}
        onOpenChange={(open) => !open && setDeletingResource(null)}
        title="Delete resource?"
        description="This removes the saved learning resource."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingResource) return
          setResources((prev) => prev.filter((item) => item.id !== deletingResource.id))
          toast.success('Resource deleted')
          setDeletingResource(null)
        }}
      />
    </div>
  )
}
