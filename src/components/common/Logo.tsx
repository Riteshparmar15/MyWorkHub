import { cn } from '@/lib/utils'

type LogoProps = {
  collapsed?: boolean
  className?: string
}

export function Logo({ collapsed = false, className }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-midnight text-white dark:bg-brand-teal dark:text-background"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
          <path
            d="M5 7h6.5a2.5 2.5 0 0 1 0 5H5V7Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M5 12h7a2.5 2.5 0 0 1 0 5H5v-5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            opacity="0.72"
          />
        </svg>
      </div>
      {!collapsed ? (
        <p className="truncate text-[13px] font-semibold tracking-tight text-foreground">
          MyWorkHub
        </p>
      ) : null}
    </div>
  )
}
