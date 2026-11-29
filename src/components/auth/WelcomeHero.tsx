import { motion, useReducedMotion } from 'framer-motion'
import {
  CalendarClock,
  CheckCircle2,
  FileText,
  FolderKanban,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { Logo } from '@/components/common/Logo'

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'Organize your work.',
    description: 'Tasks, daily focus, notes, and goals unified in one calm workspace.',
  },
  {
    icon: FolderKanban,
    title: 'Manage projects and priorities.',
    description: 'Track client deliverables, timelines, and milestones without clutter.',
  },
  {
    icon: ShieldCheck,
    title: 'Keep your personal data private.',
    description: 'Encrypted locally with Web Crypto and stored only on your device.',
  },
] as const

export function WelcomeHero() {
  const shouldReduceMotion = useReducedMotion()

  const itemVariants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 8 },
    visible: (delay: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.2,
        delay: shouldReduceMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    }),
  }

  const floatAnimation = (yOffset: number, duration: number, delay: number) =>
    shouldReduceMotion
      ? undefined
      : {
          y: [0, yOffset, 0],
          transition: {
            duration,
            repeat: Infinity,
            ease: 'easeInOut' as const,
            delay,
          },
        }

  return (
    <section
      aria-label="MyWorkHub workspace overview"
      className="relative flex flex-col justify-between gap-8 lg:pr-6"
    >
      {/* Top: Brand + Editorial Headline */}
      <div className="space-y-6">
        <motion.div
          initial="hidden"
          animate="visible"
          custom={0}
          variants={itemVariants}
          className="inline-flex items-center gap-3"
        >
          <Logo />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Lock className="h-3 w-3 text-[#4E8668]" aria-hidden="true" />
            Local-first encrypted
          </span>
        </motion.div>

        <motion.div
          initial="hidden"
          animate="visible"
          custom={0.05}
          variants={itemVariants}
          className="space-y-3"
        >
          <h1 className="max-w-xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Your work.{' '}
            <span className="text-[#426B9A] dark:text-[#6B95C4]">Your space.</span>{' '}
            <span className="text-[#D8795B]">Your control.</span>
          </h1>
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            A private workspace to organize your tasks, projects, goals, and everyday work.
          </p>
        </motion.div>

        {/* Feature Highlights */}
        <motion.ul
          initial="hidden"
          animate="visible"
          custom={0.1}
          variants={itemVariants}
          className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 lg:gap-2.5"
        >
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-lg border border-border/70 bg-card/70 px-3.5 py-2.5 shadow-[0_1px_2px_rgba(24,42,58,0.03)]"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#426B9A]/10 text-[#426B9A] dark:bg-[#426B9A]/20 dark:text-[#8FB4DC]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs leading-snug text-muted-foreground">{item.description}</p>
                </div>
              </li>
            )
          })}
        </motion.ul>
      </div>

      {/* Bottom: Subtle Layered Workspace Composition */}
      <motion.div
        initial="hidden"
        animate="visible"
        custom={0.14}
        variants={itemVariants}
        className="relative hidden rounded-2xl border border-border/80 bg-card/60 p-4 shadow-sm sm:block"
        aria-hidden="true"
      >
        <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#D8795B]" />
            <span className="text-[11px] font-semibold tracking-wide text-foreground">
              Today&apos;s Workspace Snapshot
            </span>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">AES-256-GCM</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Floating Element 1: Tasks */}
          <motion.div
            animate={floatAnimation(-3, 5.5, 0)}
            className="rounded-lg border border-border/80 bg-background/90 p-3 shadow-[0_2px_8px_rgba(24,42,58,0.04)]"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">Priority Tasks</span>
              <span className="rounded bg-[#D8795B]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#D8795B]">
                2 of 3
              </span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 text-muted-foreground line-through">
                <CheckCircle2 className="h-3 w-3 shrink-0 text-[#4E8668]" />
                <span className="truncate">Finalize Q3 roadmap</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground line-through">
                <CheckCircle2 className="h-3 w-3 shrink-0 text-[#4E8668]" />
                <span className="truncate">Review client proposal</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <span className="h-3 w-3 shrink-0 rounded-full border border-[#426B9A]" />
                <span className="truncate">Draft architecture notes</span>
              </div>
            </div>
          </motion.div>

          {/* Floating Element 2: Calendar Event */}
          <motion.div
            animate={floatAnimation(-3.5, 6.2, 0.8)}
            className="rounded-lg border border-border/80 bg-background/90 p-3 shadow-[0_2px_8px_rgba(24,42,58,0.04)]"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">Schedule</span>
              <CalendarClock className="h-3.5 w-3.5 text-[#426B9A]" />
            </div>
            <div className="space-y-1.5">
              <div className="rounded border-l-2 border-[#426B9A] bg-[#DCE5EC]/40 px-2 py-1 dark:bg-[#426B9A]/15">
                <p className="text-[11px] font-medium text-foreground">Deep Work Block</p>
                <p className="text-[10px] text-muted-foreground">09:30 – 11:30</p>
              </div>
              <div className="rounded border-l-2 border-[#D8795B] bg-[#D8795B]/10 px-2 py-1">
                <p className="text-[11px] font-medium text-foreground">Client Sync</p>
                <p className="text-[10px] text-muted-foreground">14:00 – 14:45</p>
              </div>
            </div>
          </motion.div>

          {/* Floating Element 3: Project Progress */}
          <motion.div
            animate={floatAnimation(-2.5, 5.8, 0.4)}
            className="rounded-lg border border-border/80 bg-background/90 p-3 shadow-[0_2px_8px_rgba(24,42,58,0.04)]"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">Workspace Redesign</span>
              <span className="font-mono text-[10px] font-semibold text-[#426B9A]">78%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full w-[78%] rounded-full bg-[#426B9A]" />
            </div>
            <p className="mt-1.5 text-[10px] text-muted-foreground">
              Milestone 4 · On track for Friday
            </p>
          </motion.div>

          {/* Floating Element 4: Private Note */}
          <motion.div
            animate={floatAnimation(-3, 6.6, 1.2)}
            className="rounded-lg border border-border/80 bg-background/90 p-3 shadow-[0_2px_8px_rgba(24,42,58,0.04)]"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground">Quick Note</span>
              <FileText className="h-3.5 w-3.5 text-[#8795A2]" />
            </div>
            <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
              Keep weekly sprint goals under 3 outcomes. Archive completed briefs each Friday.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
