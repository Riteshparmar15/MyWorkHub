import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type BentoCardProps = {
  children: ReactNode
  className?: string
  index?: number
  ariaLabel?: string
}

export function BentoCard({ children, className, index = 0, ariaLabel }: BentoCardProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <motion.section
      aria-label={ariaLabel}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              duration: 0.24,
              delay: Math.min(index * 0.045, 0.32),
              ease: [0.16, 1, 0.3, 1],
            }
      }
      className={cn(
        'group/bento flex flex-col rounded-[18px] border border-border/90 bg-card p-5 shadow-card transition-all duration-200 hover:border-ring/25 hover:shadow-elevated',
        className,
      )}
    >
      {children}
    </motion.section>
  )
}

type BentoCardHeaderProps = {
  title: string
  subtitle?: string
  icon?: ReactNode
  badge?: ReactNode
  action?: ReactNode
  className?: string
}

export function BentoCardHeader({
  title,
  subtitle,
  icon,
  badge,
  action,
  className,
}: BentoCardHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-2.5">
        {icon ? (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-soft text-primary">
            {icon}
          </div>
        ) : null}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle ? <p className="truncate text-xs text-text-muted">{subtitle}</p> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-1">{action}</div> : null}
    </div>
  )
}
