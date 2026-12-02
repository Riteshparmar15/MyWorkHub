import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { WelcomeHero } from '@/components/auth/WelcomeHero'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { evaluatePassphrase, MIN_PASSPHRASE_LENGTH } from '@/lib/crypto/passphrase-policy'
import { CryptoUnavailableError } from '@/lib/crypto/web-crypto'
import {
  buildPreMigrationExportJson,
  discoverLegacyInventory,
  getLegacyMigrationStatus,
  type LegacyInventory,
} from '@/lib/migration/legacy-migration'
import { cn } from '@/lib/utils'
import {
  DuplicateWorkspaceEmailError,
  FirebaseNotConfiguredError,
  useAuth,
  WorkspaceNotFoundError,
} from '@/providers/AuthProvider'

type AuthMode = 'signin' | 'signup'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function downloadJson(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function AuthScreen() {
  const {
    workspaces,
    selectedWorkspaceId,
    firebaseConfigured,
    createWorkspace,
    unlockWorkspaceByEmail,
    signInWithGoogle,
  } = useAuth()
  const shouldReduceMotion = useReducedMotion()

  const defaultMode: AuthMode = workspaces.length > 0 ? 'signin' : 'signup'
  const [mode, setMode] = useState<AuthMode>(defaultMode)
  const [hasUserToggledMode, setHasUserToggledMode] = useState(false)

  // Sign In state
  const [signInEmail, setSignInEmail] = useState('')
  const [signInPassphrase, setSignInPassphrase] = useState('')
  const [showSignInPass, setShowSignInPass] = useState(false)
  const [showRecoveryInfo, setShowRecoveryInfo] = useState(false)

  // Sign Up state
  const [fullName, setFullName] = useState('')
  const [signUpEmail, setSignUpEmail] = useState('')
  const [signUpPassphrase, setSignUpPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showSignUpPass, setShowSignUpPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)

  // Legacy migration state
  const [legacyInventory, setLegacyInventory] = useState<LegacyInventory | null>(null)
  const [migrateLegacy, setMigrateLegacy] = useState(true)

  // Feedback & submission state
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const selectedWorkspace = useMemo(
    () => workspaces.find((w) => w.id === selectedWorkspaceId) ?? workspaces[0] ?? null,
    [workspaces, selectedWorkspaceId],
  )

  useEffect(() => {
    if (!hasUserToggledMode) {
      setMode(workspaces.length > 0 ? 'signin' : 'signup')
    }
  }, [workspaces.length, hasUserToggledMode])

  useEffect(() => {
    if (selectedWorkspace && !signInEmail) {
      setSignInEmail(selectedWorkspace.email)
    }
  }, [selectedWorkspace, signInEmail])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const status = await getLegacyMigrationStatus()
        if (status?.status === 'completed') {
          if (active) setLegacyInventory(null)
          return
        }
        const inv = await discoverLegacyInventory()
        if (active) {
          setLegacyInventory(inv.totalRecords > 0 ? inv : null)
        }
      } catch {
        // Ignore discovery failure on unsupported contexts
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const strength = useMemo(() => evaluatePassphrase(signUpPassphrase), [signUpPassphrase])

  const switchMode = (next: AuthMode, prefillEmail?: string) => {
    setHasUserToggledMode(true)
    setMode(next)
    setError(null)
    setStatusMessage(null)
    setShowRecoveryInfo(false)
      if (prefillEmail && next === 'signin') {
        setSignInEmail(prefillEmail)
      }
    }

  const handleGoogleSignIn = async () => {
    setError(null)
    setGoogleLoading(true)
    setStatusMessage('Connecting with Google...')
    try {
      await signInWithGoogle(Boolean(legacyInventory && migrateLegacy))
      setStatusMessage('Signed in with Google')
    } catch (err) {
      setStatusMessage(null)
      if (err instanceof FirebaseNotConfiguredError) {
        setError(err.message)
      } else {
        const code = (err as { code?: string })?.code
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setError('Google sign-in was cancelled.')
        } else if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : ''
          setError(
            host === '127.0.0.1'
              ? '127.0.0.1 is not authorized in Firebase Console. Open http://localhost:5173 instead, or add 127.0.0.1 under Firebase Console → Authentication → Settings → Authorized domains.'
              : `Domain "${host || 'current domain'}" is not authorized in Firebase Console (Authentication → Settings → Authorized domains).`,
          )
        } else if (err instanceof Error && err.message) {
          setError(err.message)
        } else {
          setError('Could not sign in with Google. Please try again.')
        }
      }
    } finally {
      setGoogleLoading(false)
    }
  }

  const handleDevQuickWorkspace = async () => {
    if (!import.meta.env.DEV) return
    setError(null)
    setSubmitting(true)
    setStatusMessage('Creating local dev workspace...')
    try {
      const rand = new Uint8Array(12)
      crypto.getRandomValues(rand)
      const token = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('')
      const ephemeralPass = `Dev#${token}9!`
      const suffix = token.slice(0, 6)
      await createWorkspace({
        name: `Local Dev (${suffix})`,
        email: `dev-${suffix}@local.myworkhub`,
        passphrase: ephemeralPass,
        migrateLegacy: false,
      })
      setStatusMessage('Local dev workspace unlocked')
    } catch (err) {
      setStatusMessage(null)
      setError(err instanceof Error ? err.message : 'Could not start local dev workspace.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedEmail = signInEmail.trim().toLowerCase()
    if (!trimmedEmail || !EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!signInPassphrase) {
      setError('Enter your private passphrase to unlock this workspace.')
      return
    }

    setSubmitting(true)
    setStatusMessage('Deriving workspace key...')
    try {
      const ok = await unlockWorkspaceByEmail(trimmedEmail, signInPassphrase)
      if (!ok) {
        setError('Incorrect passphrase. Could not verify workspace key.')
        setStatusMessage(null)
        return
      }
      setStatusMessage('Workspace unlocked')
    } catch (err) {
      setStatusMessage(null)
      if (err instanceof WorkspaceNotFoundError) {
        setError('No local workspace found for this email address.')
      } else if (err instanceof CryptoUnavailableError) {
        setError('Web Crypto API is unavailable in this browser context. Use HTTPS or localhost.')
      } else {
        setError('Unable to unlock workspace. Please check your credentials and local storage.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = fullName.trim()
    const trimmedEmail = signUpEmail.trim().toLowerCase()

    if (!trimmedName) {
      setError('Full name is required.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!strength.valid) {
      setError(
        strength.hints[0] ??
          `Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`,
      )
      return
    }
    if (signUpPassphrase !== confirmPassphrase) {
      setError('Passphrases do not match.')
      return
    }

    setSubmitting(true)
    setStatusMessage('Initializing encrypted workspace...')
    try {
      await createWorkspace({
        name: trimmedName,
        email: trimmedEmail,
        passphrase: signUpPassphrase,
        migrateLegacy: Boolean(legacyInventory && migrateLegacy),
      })
      setStatusMessage('Workspace created')
    } catch (err) {
      setStatusMessage(null)
      if (err instanceof DuplicateWorkspaceEmailError) {
        setError(
          'A local workspace with this email already exists. Sign in instead or use another email.',
        )
      } else if (err instanceof CryptoUnavailableError) {
        setError('Web Crypto API is unavailable in this browser context. Use HTTPS or localhost.')
      } else {
        setError('Could not initialize encrypted local workspace. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const strengthBarColors = [
    'bg-danger',
    'bg-warning',
    'bg-info',
    'bg-success',
  ]

  const panelVariants = {
    initial: { opacity: 0, y: shouldReduceMotion ? 0 : 6 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: shouldReduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] as const },
    },
    exit: {
      opacity: 0,
      y: shouldReduceMotion ? 0 : -6,
      transition: { duration: shouldReduceMotion ? 0 : 0.12, ease: [0.22, 1, 0.36, 1] as const },
    },
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Subtle Clean Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Top Utility Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="text-xs font-medium text-muted-foreground">
          {workspaces.length > 0
            ? `${workspaces.length} local ${workspaces.length === 1 ? 'workspace' : 'workspaces'} on this browser`
            : 'Offline-ready encrypted workspace'}
        </div>
        <ThemeToggle />
      </header>

      {/* Main Two-Part Welcome Layout */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-6xl items-center px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          {/* Left Section — Brand Experience */}
          <WelcomeHero />

          {/* Right Section — Authentication Panel */}
          <motion.section
            aria-label="Workspace authentication"
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.2,
              delay: shouldReduceMotion ? 0 : 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full"
          >
            <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-[0_12px_36px_-12px_rgba(24,42,58,0.12)] dark:shadow-[0_12px_36px_-12px_rgba(0,0,0,0.45)] sm:p-7">
              {/* Local dev convenience (only rendered in Vite dev server, never in production) */}
              {import.meta.env.DEV ? (
                <div className="mb-4 space-y-2 rounded-xl border border-primary/25 bg-soft/60 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">Local dev runtime</span>
                    {typeof window !== 'undefined' && window.location.hostname === '127.0.0.1' ? (
                      <a
                        href={`http://localhost:${window.location.port || '5173'}${window.location.pathname}`}
                        className="font-medium text-primary hover:underline"
                      >
                        Open on localhost
                      </a>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-snug text-text-secondary">
                    Skip Google OAuth during local development by launching an encrypted local dev workspace.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleDevQuickWorkspace}
                    disabled={submitting || googleLoading}
                    className="h-8 w-full text-xs"
                  >
                    Launch Local Dev Workspace
                  </Button>
                </div>
              ) : null}

              {/* Google Sign-In (shown only when Firebase is configured) */}
              {firebaseConfigured ? (
                <div className="mb-5 space-y-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGoogleSignIn}
                    disabled={submitting || googleLoading}
                    className="h-10 w-full justify-center gap-2.5 text-sm font-medium"
                  >
                    {googleLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
                    <span>{googleLoading ? 'Signing in...' : 'Continue with Google'}</span>
                  </Button>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-border" />
                    <span className="mx-3 shrink-0 text-[11px] uppercase tracking-wider text-muted-foreground">
                      or local passphrase
                    </span>
                    <div className="flex-grow border-t border-border" />
                  </div>
                </div>
              ) : null}

              {/* Mode Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mb-6 grid grid-cols-2 rounded-lg bg-muted/70 p-1"
              >
                {(['signin', 'signup'] as const).map((tab) => {
                  const active = mode === tab
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(tab)}
                      className={cn(
                        'relative rounded-md px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.16,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute inset-0 rounded-md bg-card shadow-xs"
                        />
                      )}
                      <span className="relative z-10">
                        {tab === 'signin' ? 'Sign In' : 'Sign Up'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Error Banner */}
              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
                    className="mb-4 overflow-hidden"
                  >
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div className="space-y-1">
                        <p>{error}</p>
                        {mode === 'signup' &&
                          error.includes('already exists') &&
                          signUpEmail.trim() && (
                            <button
                              type="button"
                              onClick={() => switchMode('signin', signUpEmail.trim())}
                              className="font-semibold underline underline-offset-2 hover:opacity-80"
                            >
                              Switch to Sign In with {signUpEmail.trim().toLowerCase()}
                            </button>
                          )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Forms */}
              <AnimatePresence mode="wait" initial={false}>
                {mode === 'signin' ? (
                  <motion.form
                    key="signin-form"
                    variants={panelVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    onSubmit={handleSignIn}
                    noValidate
                    className="space-y-4"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-semibold tracking-tight text-foreground">
                        Welcome back
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Enter your local profile email and private passphrase to decrypt your
                        workspace.
                      </p>
                    </div>

                    {/* Quick Workspace Selector Pills if multiple local workspaces exist */}
                    {workspaces.length > 1 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                          <span>Recent local profiles</span>
                          {workspaces.length > 5 && (
                            <span>+{workspaces.length - 5} more via email</span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {workspaces.slice(0, 5).map((ws) => {
                            const isSelected =
                              signInEmail.trim().toLowerCase() === ws.email.toLowerCase()
                            return (
                              <button
                                key={ws.id}
                                type="button"
                                onClick={() => {
                                  setSignInEmail(ws.email)
                                  setError(null)
                                }}
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150',
                                  isSelected
                                    ? 'border-primary bg-primary/10 text-primary'
                                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                                )}
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                {ws.name}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="signin-email">Email address</Label>
                      <div className="relative">
                        <Mail
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          id="signin-email"
                          type="email"
                          autoComplete="email"
                          placeholder="alex@example.com"
                          value={signInEmail}
                          onChange={(e) => setSignInEmail(e.target.value)}
                          className="pl-9 transition-shadow duration-150"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signin-passphrase">Passphrase</Label>
                        <button
                          type="button"
                          onClick={() => setShowRecoveryInfo((v) => !v)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary transition-colors hover:underline"
                        >
                          <HelpCircle className="h-3 w-3" aria-hidden="true" />
                          Forgot passphrase?
                        </button>
                      </div>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          id="signin-passphrase"
                          type={showSignInPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Enter your private passphrase"
                          value={signInPassphrase}
                          onChange={(e) => setSignInPassphrase(e.target.value)}
                          className="pl-9 pr-10 transition-shadow duration-150"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignInPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                          aria-label={showSignInPass ? 'Hide passphrase' : 'Show passphrase'}
                        >
                          {showSignInPass ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Local Recovery Limitations Disclosure */}
                    <AnimatePresence initial={false}>
                      {showRecoveryInfo && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
                          className="overflow-hidden"
                        >
                          <div className="rounded-lg border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                            <p className="font-semibold text-foreground">
                              Local-first zero-knowledge recovery
                            </p>
                            <p className="mt-1">
                              MyWorkHub has no server and never stores your passphrase or encryption
                              key. Passphrases cannot be reset via email. If you have an encrypted
                              backup file (`.mwhbackup`), you can restore it after creating a new
                              workspace.
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {statusMessage ?? 'Unlocking...'}
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          Sign In
                          <ArrowRight className="ml-auto h-4 w-4 opacity-70" />
                        </>
                      )}
                    </Button>

                    <p className="pt-1 text-center text-xs text-muted-foreground">
                      New to this browser?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-semibold text-primary hover:underline"
                      >
                        Create a workspace
                      </button>
                    </p>
                  </motion.form>
                ) : (
                  <motion.form
                    key="signup-form"
                    variants={panelVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    onSubmit={handleSignUp}
                    noValidate
                    className="space-y-3.5"
                  >
                    <div className="space-y-1">
                      <h2 className="text-lg font-semibold tracking-tight text-foreground">
                        Create your workspace
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Your passphrase derives an AES-256-GCM key locally and is never stored.
                      </p>
                    </div>

                    {/* Legacy Migration Banner */}
                    {legacyInventory && (
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                        <div className="flex items-start gap-2.5">
                          <DatabaseBackup className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className="text-xs font-semibold text-foreground">
                              Existing data detected ({legacyInventory.totalRecords} records)
                            </p>
                            <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={migrateLegacy}
                                onChange={(e) => setMigrateLegacy(e.target.checked)}
                                className="rounded border-border"
                              />
                              Encrypt &amp; import into this new workspace
                            </label>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-[11px]"
                              onClick={() =>
                                downloadJson(
                                  `myworkhub-pre-migration-${new Date().toISOString().slice(0, 10)}.json`,
                                  buildPreMigrationExportJson(legacyInventory),
                                )
                              }
                            >
                              <Download className="h-3 w-3" />
                              Pre-Migration Backup
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="signup-name">Full name</Label>
                        <div className="relative">
                          <User
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            id="signup-name"
                            type="text"
                            autoComplete="name"
                            placeholder="Alex Morgan"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="pl-9"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="signup-email">Email address</Label>
                        <div className="relative">
                          <Mail
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            id="signup-email"
                            type="email"
                            autoComplete="email"
                            placeholder="alex@example.com"
                            value={signUpEmail}
                            onChange={(e) => setSignUpEmail(e.target.value)}
                            className="pl-9"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-passphrase">Create passphrase</Label>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          id="signup-passphrase"
                          type={showSignUpPass ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder={`Minimum ${MIN_PASSPHRASE_LENGTH} characters`}
                          value={signUpPassphrase}
                          onChange={(e) => setSignUpPassphrase(e.target.value)}
                          className="pl-9 pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignUpPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                          aria-label={showSignUpPass ? 'Hide passphrase' : 'Show passphrase'}
                        >
                          {showSignUpPass ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {/* Passphrase Strength Meter */}
                      <div className="space-y-1 pt-0.5">
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 2, 3, 4].map((level) => (
                            <div
                              key={level}
                              className={cn(
                                'h-1.5 rounded-full transition-colors duration-150',
                                signUpPassphrase && strength.score >= level
                                  ? strengthBarColors[Math.max(0, strength.score - 1)]
                                  : 'bg-muted',
                              )}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>
                            Strength:{' '}
                            <strong className="font-medium text-foreground">
                              {signUpPassphrase ? strength.label : 'Not set'}
                            </strong>
                          </span>
                          {strength.valid && (
                            <span className="inline-flex items-center gap-1 text-success">
                              <CheckCircle2 className="h-3 w-3" />
                              Policy met
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-confirm">Confirm passphrase</Label>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <Input
                          id="signup-confirm"
                          type={showConfirmPass ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Re-enter your passphrase"
                          value={confirmPassphrase}
                          onChange={(e) => setConfirmPassphrase(e.target.value)}
                          className="pl-9 pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPass((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                          aria-label={showConfirmPass ? 'Hide confirmation' : 'Show confirmation'}
                        >
                          {showConfirmPass ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {statusMessage ?? 'Creating workspace...'}
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          Create My Workspace
                        </>
                      )}
                    </Button>

                    <p className="pt-1 text-center text-xs text-muted-foreground">
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="font-semibold text-primary hover:underline"
                      >
                        Sign in.
                      </button>
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  )
}
