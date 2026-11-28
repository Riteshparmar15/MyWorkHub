import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

type ProgressRingProps = {
  value: number
  size?: number
  strokeWidth?: number
  className?: string
  label?: string
  showValue?: boolean
}

export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  className,
  label,
  showValue = true,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="text-brand-teal"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      </svg>
      {(showValue || label) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {showValue ? (
            <span
              className={cn(
                'font-medium text-foreground',
                size < 48 ? 'text-[10px]' : 'text-sm',
              )}
            >
              {clamped}%
            </span>
          ) : null}
          {label ? <span className="text-[10px] text-muted-foreground">{label}</span> : null}
        </div>
      )}
    </div>
  )
}
