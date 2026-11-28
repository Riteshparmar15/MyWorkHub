import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={cn('mx-auto w-full max-w-6xl', className)}
    >
      <PageHeader
        title={title}
        description={description}
        badge="Coming in later phases"
        actions={
          <Button variant="soft" size="sm">
            <Sparkles />
            Preview mode
          </Button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="relative border-b border-border bg-gradient-to-br from-soft/80 via-card to-mint/20 px-6 py-8 sm:px-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(167,243,208,0.18),transparent_45%)]" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                <Icon className="h-5 w-5" />
              </div>
              <div className="space-y-2">
                <Badge variant="mint">{phase}</Badge>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Foundation ready for {title}
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                  This route is wired into the app shell. Full module functionality will land in the
                  upcoming build phases with demo data, CRUD flows, and rich interactions.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-3">
          {previewCards.map((card, index) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * index, duration: 0.2 }}
              className="rounded-2xl border border-border bg-background/70 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-card"
            >
              <p className="text-sm font-medium text-foreground">{card.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{card.description}</p>
            </motion.div>
          ))}
        </div>

        <div className="border-t border-border bg-muted/40 px-6 py-5 sm:px-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Planned capabilities
          </p>
          <div className="flex flex-wrap gap-2">
            {highlights.map((item) => (
              <Badge key={item} variant="outline" className="bg-card">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
