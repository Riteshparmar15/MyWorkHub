import { motion, useReducedMotion } from 'framer-motion'
import { CalendarClock, Check, Clock, FolderKanban, Lock } from 'lucide-react'
import { useRandomDrift } from '@/components/auth/useRandomDrift'

export function WorkspacePreview() {
  const shouldReduceMotion = useReducedMotion()
  const previewCardDrift = useRandomDrift({
    maxX: 17,
    maxY: 18,
    maxRotate: 1.6,
    speed: 15.5,
  })
  const tasksTileDrift = useRandomDrift({ maxX: 4, maxY: 4.5, maxRotate: 0.9, speed: 6 })
  const timerTileDrift = useRandomDrift({ maxX: 4, maxY: 4.5, maxRotate: 0.9, speed: 6.4 })
  const scheduleTileDrift = useRandomDrift({ maxX: 4, maxY: 4.5, maxRotate: 0.9, speed: 5.7 })
  const projectTileDrift = useRandomDrift({ maxX: 4, maxY: 4.5, maxRotate: 0.9, speed: 6.2 })

  return (
    <motion.section
      aria-label="MyWorkHub workspace preview"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
      style={previewCardDrift.driftStyle}
      className="order-2 relative flex flex-col justify-between overflow-hidden rounded-[26px] border-2 border-[#252B3D] bg-[#131724] p-6 text-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.4)] sm:p-8 lg:order-1"
    >
      {/* Internal Subtle Indigo & Teal Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(99, 102, 241, 0.75) 0%, transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(20, 184, 166, 0.7) 0%, transparent 70%)',
        }}
      />

      {/* Editorial Brand Header */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M5 7h6.5a2.5 2.5 0 0 1 0 5H5V7Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M5 12h7a2.5 2.5 0 0 1 0 5H5v-5Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                  opacity="0.75"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight text-white">MyWorkHub</span>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
            <Lock className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
            AES-256-GCM Local Vault
          </span>
        </div>

        <div className="space-y-2 pt-1">
          <h1 className="max-w-md text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[1.95rem] sm:leading-[1.15]">
            Focus better.{' '}
            <span className="text-[#5EEAD4]">Ship calm.</span>
          </h1>
          <p className="max-w-md text-[13px] leading-relaxed text-slate-300/90 sm:text-sm">
            Tasks, schedule blocks, deep work timer, and projects — unified in a modular workspace encrypted on your device.
          </p>
        </div>
      </motion.div>

      {/* Dark Glass Bento Workspace Preview */}
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.3,
          delay: shouldReduceMotion ? 0 : 0.06,
          ease: [0.16, 1, 0.3, 1],
        }}
        aria-hidden="true"
        className="relative z-10 mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12"
      >
        {/* Tile 1: Priority Tasks */}
        <motion.div
          style={tasksTileDrift.driftStyle}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
          transition={{ duration: 0.16 }}
          className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.08] sm:col-span-7"
        >
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Priority Tasks</span>
              <span className="rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5EEAD4]">
                2 / 3
              </span>
            </div>
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#818CF8] to-[#2DD4BF]" />
            </div>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-2 text-slate-400 line-through">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#14B8A6] text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={2.75} />
                </span>
                <span className="truncate">Finalize Q4 sprint goals</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400 line-through">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#14B8A6] text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={2.75} />
                </span>
                <span className="truncate">Send client milestone update</span>
              </li>
              <li className="flex items-center justify-between gap-2 font-medium text-white">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-4 w-4 shrink-0 rounded border border-white/30 bg-white/5" />
                  <span className="truncate">Review product roadmap</span>
                </span>
                <span className="shrink-0 rounded bg-[#6366F1]/25 px-1.5 py-0.5 text-[10px] font-medium text-[#A5B4FC]">
                  Today
                </span>
              </li>
            </ul>
          </div>
        </motion.div>

        {/* Tile 2: Deep Work Timer */}
        <motion.div
          style={timerTileDrift.driftStyle}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
          transition={{ duration: 0.16 }}
          className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.08] sm:col-span-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Deep Work</span>
            <Clock className="h-3.5 w-3.5 text-[#A5B4FC]" />
          </div>
          <div className="my-2 flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-2xl font-semibold tracking-tight text-white">25:00</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2DD4BF]" />
                Ready to focus
              </p>
            </div>
            <svg width="46" height="46" className="-rotate-90 shrink-0">
              <circle
                cx="23"
                cy="23"
                r="18"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="4"
              />
              <circle
                cx="23"
                cy="23"
                r="18"
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="113"
                strokeDashoffset="28"
              />
            </svg>
          </div>
        </motion.div>

        {/* Tile 3: Schedule */}
        <motion.div
          style={scheduleTileDrift.driftStyle}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.08] sm:col-span-6"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Schedule</span>
            <CalendarClock className="h-3.5 w-3.5 text-[#A5B4FC]" />
          </div>
          <div className="space-y-2">
            <div className="rounded-xl border-l-2 border-[#818CF8] bg-white/[0.06] px-2.5 py-1.5">
              <p className="truncate text-[11px] font-medium text-white">Deep Work Session</p>
              <p className="font-mono text-[10px] text-slate-400">09:30 – 11:30</p>
            </div>
            <div className="rounded-xl border-l-2 border-[#2DD4BF] bg-white/[0.06] px-2.5 py-1.5">
              <p className="truncate text-[11px] font-medium text-white">Design Sync</p>
              <p className="font-mono text-[10px] text-slate-400">14:00 – 14:45</p>
            </div>
          </div>
        </motion.div>

        {/* Tile 4: Active Project */}
        <motion.div
          style={projectTileDrift.driftStyle}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
          transition={{ duration: 0.16 }}
          className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-4 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.08] sm:col-span-6"
        >
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate text-xs font-semibold text-white">
                <FolderKanban className="h-3.5 w-3.5 text-[#A5B4FC]" />
                Workspace Refresh
              </span>
              <span className="shrink-0 rounded-full bg-[#2DD4BF]/15 px-2 py-0.5 text-[10px] font-medium text-[#5EEAD4]">
                On track
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[78%] rounded-full bg-[#2DD4BF]" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-300">
            Milestone 4 · <span className="font-mono text-white">78%</span> complete
          </p>
        </motion.div>
      </motion.div>
    </motion.section>
  )
}
