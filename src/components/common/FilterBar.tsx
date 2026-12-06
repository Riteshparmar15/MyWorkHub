import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type FilterBarProps = {
  search: string
  onSearchChange: (value: string) => void
  placeholder?: string
  children?: ReactNode
  className?: string
}

export function FilterBar({
  search,
  onSearchChange,
  placeholder = 'Search...',
  children,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-lg border border-border bg-card/80 p-2.5 sm:p-3 lg:flex-row lg:items-center',
        className,
      )}
    >
      <div className="relative w-full lg:max-w-xs">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={placeholder}
          className="h-9 border-border bg-background pl-8 text-[13px] shadow-none"
          aria-label={placeholder}
        />
      </div>
      {children ? (
        <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">{children}</div>
      ) : null}
    </div>
  )
}
