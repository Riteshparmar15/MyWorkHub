import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Priority } from '@/types'

const priorityStyles: Record<Priority, string> = {
  low: 'border-transparent bg-muted text-muted-foreground',
  medium:
    'border-transparent bg-[color-mix(in_srgb,var(--info)_14%,transparent)] text-info',
  high: 'border-transparent bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] text-warning',
  urgent:
    'border-transparent bg-[color-mix(in_srgb,var(--danger)_14%,transparent)] text-danger',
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
    <Badge className={cn('rounded-md px-1.5 py-0 text-[11px]', priorityStyles[priority], className)}>
      {priorityLabels[priority]}
    </Badge>
  )
}
