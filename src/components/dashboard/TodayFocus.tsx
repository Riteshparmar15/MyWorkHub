import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { FocusItem } from '@/types'

type TodayFocusProps = {
  items: FocusItem[]
}

export function TodayFocus({ items: initialItems }: TodayFocusProps) {
  const [items, setItems] = useState(initialItems)
  const completedCount = items.filter((item) => item.completed).length

  const toggle = (id: string) => {
    setItems((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      )
      const target = next.find((item) => item.id === id)
      if (target?.completed) {
        toast.success('Focus item completed', { description: target.title })
      }
      return next
    })
  }

  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium text-foreground">Today&apos;s focus</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            {completedCount} of {items.length} cleared
          </p>
        </div>
        <Button asChild variant="soft" size="sm">
          <Link to="/my-day">Open My Day</Link>
        </Button>
      </div>

      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              className={cn(
                'flex w-full items-start gap-3 px-1 py-3 text-left transition-ui hover:bg-hover/60',
                item.completed && 'opacity-60',
              )}
            >
              <span className="mt-0.5 shrink-0 text-muted-foreground">
                {item.completed ? (
                  <motion.span
                    key="done"
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.16 }}
                    className="inline-flex"
                  >
                    <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                  </motion.span>
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={cn(
                      'text-[13px] font-medium text-foreground',
                      item.completed && 'line-through decoration-muted-foreground/70',
                    )}
                  >
                    {item.title}
                  </p>
                  <PriorityBadge priority={item.priority} />
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {item.project} · {item.dueLabel}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
