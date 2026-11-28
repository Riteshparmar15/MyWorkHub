import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type StatusBadgeProps = {
  label: string
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'mint'
  className?: string
}

const toneMap = {
  default: 'secondary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'outline',
  mint: 'mint',
} as const

export function StatusBadge({ label, tone = 'default', className }: StatusBadgeProps) {
  return (
    <Badge variant={toneMap[tone]} className={cn(className)}>
      {label}
    </Badge>
  )
}
