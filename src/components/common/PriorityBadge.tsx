import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Priority } from '@/types'

const priorityStyles: Record<Priority, string> = {
  low: 'border-transparent bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  medium: 'border-transparent bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  high: 'border-transparent bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  urgent: 'border-transparent bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
}

const priorityLabels: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

type PriorityBadgeProps = {
  priority: Priority
  className?: string
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  return (
    <Badge className={cn(priorityStyles[priority], className)}>{priorityLabels[priority]}</Badge>
  )
}
