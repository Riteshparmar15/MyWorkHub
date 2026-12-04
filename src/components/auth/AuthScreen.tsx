import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { AnimatedAuthBackdrop } from '@/components/auth/AnimatedAuthBackdrop'
import { useRandomDrift } from '@/components/auth/useRandomDrift'
import { WorkspacePreview } from '@/components/auth/WorkspacePreview'
import { Logo } from '@/components/common/Logo'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { formatGoogleAuthError } from '@/lib/firebase'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/AuthProvider'

export function AuthScreen() {
  const { firebaseConfigured, enterGuestMode, signInWithGoogle } = useAuth()
  const shouldReduceMotion = useReducedMotion()

  const [error, setError] = useState<string | null>(null)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)
  const [isActionActive, setIsActionActive] = useState(false)

  const handleGoogleSignIn = async () => {
    setError(null)
    setGoogleLoading(true)
    try {
      await signInWithGoogle(false)
    } catch (err) {
      setError(formatGoogleAuthError(err))
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleGuestContinue = async () => {
    setError(null)
    setGuestLoading(true)
    try {
      await enterGuestMode()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start guest session.')
    } finally {
      setGuestLoading(false)
    }
  }

  const busy = googleLoading || guestLoading
  const loginCardDrift = useRandomDrift({
    maxX: 17,
    maxY: 18,
    maxRotate: 1.6,
    speed: 16,
    paused: busy || isActionActive,
  })

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
      {/* Unique Kinetic Theme Background */}
      <AnimatedAuthBackdrop />

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <div className="rounded-full border border-[#CBD5E1] bg-card/85 px-3 py-1 backdrop-blur-md dark:border-[#3D4657]">
          <Logo />
        </div>
        <div className="rounded-full border border-[#CBD5E1] bg-card/85 p-0.5 backdrop-blur-md dark:border-[#3D4657]">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Split Bento Preview + Flagship Login Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-8 lg:py-10">
        <div className="grid w-full items-stretch gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* Left: Flagship Bento Workspace Preview */}
          <WorkspacePreview />

          {/* Right: Crisp Framed Login Card */}
          <motion.section
            aria-label="Sign in to MyWorkHub"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="order-1 flex items-center lg:order-2"
          >
            <motion.div
              style={loginCardDrift.driftStyle}
              className="mx-auto flex w-full max-w-[440px] flex-col justify-between space-y-6 rounded-[26px] border-2 border-[#CBD5E1] bg-card/90 p-6 shadow-[0_24px_56px_-16px_rgba(15,23,42,0.16)] backdrop-blur-2xl sm:p-8 dark:border-[#434D60] dark:bg-card/85 dark:shadow-[0_24px_60px_-16px_rgba(0,0,0,0.6)]"
            >
              {/* Brand Intro */}
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-text-secondary dark:border-[#3D4657]">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" aria-hidden="true" />
                  Personal Productivity Hub
                </div>
                <h2 className="pt-1 text-[1.7rem] font-bold tracking-[-0.03em] text-foreground">
                  Welcome back
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  Sign in with Google to sync your encrypted vault, or explore freely as a guest.
                </p>
              </div>

              {/* Error Banner */}
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-3 text-xs text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              ) : null}

              {/* Primary & Secondary Auth Options */}
              <div
                className="space-y-3.5"
                onMouseEnter={() => setIsActionActive(true)}
                onMouseLeave={() => setIsActionActive(false)}
                onFocusCapture={() => setIsActionActive(true)}
                onBlurCapture={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setIsActionActive(false)
                  }
                }}
              >
                {/* 1. Primary Option: High-Craft Google CTA */}
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion || busy || !firebaseConfigured ? undefined : { y: -1.5 }}
                  whileTap={shouldReduceMotion || busy || !firebaseConfigured ? undefined : { scale: 0.99 }}
                  onClick={() => void handleGoogleSignIn()}
                  disabled={busy || !firebaseConfigured}
                  className={cn(
                    'group flex h-13 w-full items-center gap-3.5 rounded-2xl px-4 text-left text-sm font-semibold text-white transition-all duration-150',
                    'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] hover:from-[#4338CA] hover:to-[#4F46E5]',
                    'shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-6px_rgba(79,70,229,0.5)]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'disabled:pointer-events-none disabled:opacity-50',
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs">
                    {googleLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                    ) : (
                      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          fill="#EA4335"
                        />
                      </svg>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold leading-tight">
                      {googleLoading ? 'Signing in with Google...' : 'Continue with Google'}
                    </span>
                    <span className="block text-[11px] font-normal text-white/80">
                      Sync &amp; backup your workspace
                    </span>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-white/90 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </motion.button>

                {!firebaseConfigured ? (
                  <p className="text-center text-xs text-text-muted">
                    Google OAuth is unavailable in this environment — continue as Guest below.
                  </p>
                ) : null}

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-border" />
                  <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                    or
                  </span>
                  <div className="flex-grow border-t border-border" />
                </div>

                {/* 2. Secondary Option: Inviting Guest Access */}
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion || busy ? undefined : { y: -1 }}
                  whileTap={shouldReduceMotion || busy ? undefined : { scale: 0.99 }}
                  onClick={() => void handleGuestContinue()}
                  disabled={busy}
                  className={cn(
                    'group flex h-12 w-full items-center gap-3 rounded-2xl border-[1.5px] border-[#CBD5E1] bg-surface-secondary/75 px-4 text-left transition-all duration-150 dark:border-[#434D60]',
                    'hover:border-primary/45 hover:bg-hover',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    'disabled:pointer-events-none disabled:opacity-50',
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-2xs">
                    {guestLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : (
                      <User className="h-4 w-4 text-text-secondary" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-foreground">
                      {guestLoading ? 'Opening guest space...' : 'Continue as Guest'}
                    </span>
                    <span className="block text-[11px] text-text-muted">
                      Explore instantly · temporary session
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand-teal/15 px-2.5 py-0.5 text-[10px] font-semibold text-success">
                    Try free
                  </span>
                </motion.button>
              </div>

              {/* Clean Local-First Security Strip */}
              <div className="rounded-2xl border border-[#CBD5E1] bg-surface-secondary/60 p-3.5 dark:border-[#3D4657]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>Local-first privacy guarantee</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-text-secondary">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2 py-0.5">
                    <Lock className="h-3 w-3 text-brand-teal" aria-hidden="true" />
                    AES-256-GCM
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2 py-0.5">
                    <CheckCircle2 className="h-3 w-3 text-success" aria-hidden="true" />
                    On-device keys
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-card px-2 py-0.5">
                    <EyeOff className="h-3 w-3 text-primary" aria-hidden="true" />
                    Zero tracking
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.section>
        </div>
      </main>
    </div>
  )
}
