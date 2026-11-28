import { motion } from 'framer-motion'
import { CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { FocusItem } from '@/types'

type TodayFocusProps = {
  items: FocusItem[]
}

export function TodayFocus({ items }: TodayFocusProps) {
  const completedCount = items.filter((item) => item.completed).length

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: 0.08 }}
      className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Today&apos;s focus</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {completedCount}/{items.length} focus items cleared
          </p>
        </div>
        <Button asChild variant="soft" size="sm">
          <Link to="/my-day">Open My Day</Link>
        </Button>
      </div>

      <ul className="space-y-2.5">
        {items.map((item, index) => (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.04 * index, duration: 0.2 }}
            className={cn(
              'flex items-start gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-3 transition-colors hover:border-primary/25',
              item.completed && 'opacity-70',
            )}
          >
            {item.completed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={cn(
                    'text-sm font-medium text-foreground',
                    item.completed && 'line-through decoration-muted-foreground/70',
                  )}
                >
                  {item.title}
                </p>
                <PriorityBadge priority={item.priority} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {item.project} · {item.dueLabel}
              </p>
            </div>
          </motion.li>
        ))}
      </ul>
    </motion.section>
  )
}
