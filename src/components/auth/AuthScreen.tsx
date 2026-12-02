import { AlertCircle, ArrowRight, Info, Loader2, ShieldCheck, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { WelcomeHero } from '@/components/auth/WelcomeHero'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { formatGoogleAuthError } from '@/lib/firebase'
import { useAuth } from '@/providers/AuthProvider'

export function AuthScreen() {
  const { firebaseConfigured, enterGuestMode, signInWithGoogle } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [enteringGuest, setEnteringGuest] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleGuestVisit = async () => {
    setError(null)
    setEnteringGuest(true)
    try {
      await enterGuestMode()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start guest visit.')
    } finally {
      setEnteringGuest(false)
    }
  }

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

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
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

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6">
        <div className="text-xs font-medium text-muted-foreground">
          Temporary Guest Preview Mode
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-4.5rem)] w-full max-w-6xl items-center px-4 py-8 sm:px-6 lg:py-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <WelcomeHero />

          <section aria-label="Guest visit access" className="w-full">
            <div className="mx-auto w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-6 shadow-elevated sm:p-7">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Temporary Guest Visit
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  Explore MyWorkHub as Guest
                </h2>
                <p className="text-xs leading-relaxed text-text-secondary">
                  No sign-in or passphrase is required. You are entering as a temporary guest user for visiting and previewing the site.
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs text-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <p className="leading-relaxed">
                  <strong>Temporary session notice:</strong> Guest workspace data is temporary for this visit and resets when you start a new session or clear browser storage.
                </p>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2.5 text-xs text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <Button
                type="button"
                onClick={() => void handleGuestVisit()}
                disabled={enteringGuest || googleLoading}
                className="h-10 w-full justify-center gap-2 rounded-xl"
              >
                {enteringGuest ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                <span>{enteringGuest ? 'Opening guest workspace...' : 'Visit as Guest User'}</span>
                <ArrowRight className="ml-auto h-4 w-4 opacity-75" />
              </Button>

              {firebaseConfigured ? (
                <>
                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-border" />
                    <span className="mx-3 shrink-0 text-[11px] uppercase tracking-wider text-muted-foreground">
                      or
                    </span>
                    <div className="flex-grow border-t border-border" />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleGoogleSignIn()}
                    disabled={enteringGuest || googleLoading}
                    className="h-10 w-full justify-center gap-2.5 rounded-xl text-sm font-medium"
                  >
                    {googleLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>{googleLoading ? 'Signing in...' : 'Continue with Google'}</span>
                  </Button>
                </>
              ) : null}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
