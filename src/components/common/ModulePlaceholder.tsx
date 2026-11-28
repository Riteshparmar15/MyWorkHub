import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type PreviewCard = {
  title: string
  description: string
}

type ModulePlaceholderProps = {
  title: string
  description: string
  icon: LucideIcon
  phase: string
  highlights: string[]
  previewCards: PreviewCard[]
  className?: string
}

export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  phase,
  highlights,
  previewCards,
  className,
}: ModulePlaceholderProps) {
  return (
    <div className={cn('mx-auto w-full max-w-6xl space-y-4', className)}>
      <PageHeader title={title} description={description} badge="Coming later" />

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
        <div className="border-b border-border bg-surface-secondary px-4 py-5 sm:px-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-midnight text-white dark:bg-brand-teal dark:text-background">
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="space-y-1.5">
              <Badge variant="secondary">{phase}</Badge>
              <h2 className="text-[15px] font-medium text-foreground">Foundation ready for {title}</h2>
              <p className="max-w-xl text-[13px] leading-relaxed text-muted-foreground">
                This route is wired into the app shell. Full module interactions land in later
                phases.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {previewCards.map((card) => (
            <div key={card.title} className="rounded-md border border-border bg-surface-secondary/70 p-3">
              <p className="text-[13px] font-medium text-foreground">{card.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {card.description}
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-border px-4 py-4 sm:px-5">
          <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Planned capabilities
          </p>
          <div className="flex flex-wrap gap-1.5">
            {highlights.map((item) => (
              <Badge key={item} variant="outline">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
