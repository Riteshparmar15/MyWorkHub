import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { DEMO_USER } from '@/lib/constants'
import {
  DASHBOARD_DEMO_LABEL,
  formatDashboardDate,
  getGreeting,
  motivationalMessages,
} from '@/data/dashboard'

type WelcomeSectionProps = {
  completedToday: number
  pendingToday: number
}

export function WelcomeSection({ completedToday, pendingToday }: WelcomeSectionProps) {
  const firstName = DEMO_USER.name.split(' ')[0]
  const messageIndex = new Date().getDay() % motivationalMessages.length
  const message = motivationalMessages[messageIndex]

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-card"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(167,243,208,0.18),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(118,86,232,0.14),transparent_40%)]" />
      <div className="relative flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between lg:p-7">
        <div className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mint">{DASHBOARD_DEMO_LABEL}</Badge>
            <span className="text-xs text-muted-foreground">{formatDashboardDate()}</span>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {getGreeting()}, {firstName}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Your space. Your pace. Make today count.
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5 backdrop-blur-sm">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-sm leading-relaxed text-foreground/90">{message}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:min-w-[220px]">
          <div className="rounded-xl border border-border bg-background/70 px-3.5 py-3">
            <p className="text-xs text-muted-foreground">Done today</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{completedToday}</p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 px-3.5 py-3">
            <p className="text-xs text-muted-foreground">Still open</p>
            <p className="mt-1 text-2xl font-semibold text-foreground">{pendingToday}</p>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
