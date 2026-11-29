import { BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { ProgressBar } from '@/components/common/ProgressBar'
import { Button } from '@/components/ui/button'
import { summarizeLearning } from '@/lib/dashboard-utils'
import type { Course, StudySession } from '@/types'

type LearningSnapshotProps = {
  courses: Course[]
  studySessions: StudySession[]
}

export function LearningSnapshot({ courses, studySessions }: LearningSnapshotProps) {
  const { active, completed, avgProgress } = summarizeLearning(courses)
  const totalMinutes = studySessions.reduce((sum, session) => sum + session.minutes, 0)
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-section-title text-foreground">Learning progress</h2>
          <p className="mt-0.5 text-meta">
            {courses.length} {courses.length === 1 ? 'course' : 'courses'} · {hours}h {mins}m logged
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/learning">Learning</Link>
        </Button>
      </div>

      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses tracked"
          description="Add a course in Learning to monitor your study progress."
          className="py-8"
        />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 rounded-md border border-border bg-surface-secondary/70 p-3 text-center">
            <div>
              <p className="text-lg font-semibold text-foreground">{active.length}</p>
              <p className="text-[11px] text-text-secondary">In progress</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{completed.length}</p>
              <p className="text-[11px] text-text-secondary">Completed</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">{avgProgress}%</p>
              <p className="text-[11px] text-text-secondary">Average</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {(active.length > 0 ? active : courses).slice(0, 3).map((course) => (
              <Link
                key={course.id}
                to="/learning"
                className="block rounded-md border border-border bg-surface-secondary/50 p-2.5 transition-ui hover:bg-hover"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-medium text-foreground">
                    {course.title}
                  </span>
                  <span className="shrink-0 text-[11px] text-text-muted">{course.category}</span>
                </div>
                <ProgressBar value={course.progress} showLabel />
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
