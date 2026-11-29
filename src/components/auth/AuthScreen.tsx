import { Download, Eye, EyeOff, KeyRound, Lock, Plus, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Logo } from '@/components/common/Logo'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { evaluatePassphrase } from '@/lib/crypto/passphrase-policy'
import {
  buildPreMigrationExportJson,
  discoverLegacyInventory,
  getLegacyMigrationStatus,
  type LegacyInventory,
} from '@/lib/migration/legacy-migration'
import { cn } from '@/lib/utils'
import { useAuth } from '@/providers/AuthProvider'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AuthScreen() {
  const {
    workspaces,
    selectedWorkspaceId,
    selectWorkspace,
    createWorkspace,
    unlockWorkspace,
  } = useAuth()

  const [mode, setMode] = useState<'unlock' | 'create'>(() =>
    workspaces.length === 0 ? 'create' : 'unlock',
  )

  // Unlock state
  const [unlockPassphrase, setUnlockPassphrase] = useState('')
  const [showUnlockPass, setShowUnlockPass] = useState(false)
  const [unlockError, setUnlockError] = useState('')
  const [unlockBusy, setUnlockBusy] = useState(false)

  // Create state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [showCreatePass, setShowCreatePass] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createBusy, setCreateBusy] = useState(false)
  const [legacyInventory, setLegacyInventory] = useState<LegacyInventory | null>(null)
  const [migrateLegacy, setMigrateLegacy] = useState(true)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const status = await getLegacyMigrationStatus()
      if (cancelled || status?.status === 'completed') return
      const inv = await discoverLegacyInventory()
      if (!cancelled && inv.totalRecords > 0) {
        setLegacyInventory(inv)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const downloadPreMigrationExport = () => {
    if (!legacyInventory) return
    const blob = new Blob([buildPreMigrationExportJson(legacyInventory)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `myworkhub-pre-migration-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const strength = useMemo(() => evaluatePassphrase(passphrase), [passphrase])
  const effectiveMode = workspaces.length === 0 ? 'create' : mode

  const handleUnlock = async (event: React.FormEvent) => {
    event.preventDefault()
    setUnlockError('')
    const targetId = selectedWorkspaceId ?? workspaces[0]?.id
    if (!targetId) {
      setUnlockError('Select a workspace to unlock.')
      return
    }
    if (!unlockPassphrase) {
      setUnlockError('Enter your private passphrase.')
      return
    }

    setUnlockBusy(true)
    try {
      const ok = await unlockWorkspace(targetId, unlockPassphrase)
      if (!ok) {
        setUnlockError('Incorrect passphrase. Decryption verification failed.')
      } else {
        setUnlockPassphrase('')
      }
    } catch {
      setUnlockError('Could not unlock workspace in this browser.')
    } finally {
      setUnlockBusy(false)
    }
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreateError('')
    if (!name.trim()) {
      setCreateError('Full name is required.')
      return
    }
    if (!EMAIL_RE.test(email.trim())) {
      setCreateError('Enter a valid email address.')
      return
    }
    if (!strength.valid) {
      setCreateError('Passphrase does not meet the minimum security policy.')
      return
    }
    if (passphrase !== confirmPassphrase) {
      setCreateError('Passphrases do not match.')
      return
    }

    setCreateBusy(true)
    try {
      await createWorkspace({ name, email, passphrase, migrateLegacy: Boolean(legacyInventory && migrateLegacy) })
      setPassphrase('')
      setConfirmPassphrase('')
    } catch {
      setCreateError('Could not initialize encrypted workspace. Ensure Web Crypto is available.')
    } finally {
      setCreateBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-5 rounded-lg border border-border bg-card p-6 shadow-card sm:p-7">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-soft px-2 py-1 text-[11px] font-medium text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-blue" />
              Encrypted local-first workspace
            </div>
            <h1 className="text-page-title text-foreground">
              {effectiveMode === 'unlock' ? 'Unlock workspace' : 'Create local workspace'}
            </h1>
            <p className="text-meta">
              {effectiveMode === 'unlock'
                ? 'Your records are encrypted at rest with AES-256-GCM. Enter your passphrase to decrypt.'
                : 'Set up a local profile and private passphrase. No data leaves this browser.'}
            </p>
          </div>

          {effectiveMode === 'unlock' ? (
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="auth-workspace-select">Workspace profile</Label>
                <Select
                  id="auth-workspace-select"
                  value={selectedWorkspaceId ?? workspaces[0]?.id ?? ''}
                  onChange={(e) => {
                    selectWorkspace(e.target.value)
                    setUnlockError('')
                  }}
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name} ({ws.email})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-unlock-passphrase">Private passphrase</Label>
                <div className="relative">
                  <Input
                    id="auth-unlock-passphrase"
                    type={showUnlockPass ? 'text' : 'password'}
                    value={unlockPassphrase}
                    onChange={(e) => {
                      setUnlockPassphrase(e.target.value)
                      if (unlockError) setUnlockError('')
                    }}
                    placeholder="Enter your workspace passphrase"
                    className="pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowUnlockPass((v) => !v)}
                    aria-label={showUnlockPass ? 'Hide passphrase' : 'Show passphrase'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showUnlockPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {unlockError ? (
                <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
                  {unlockError}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={unlockBusy}>
                <Lock className="h-4 w-4" />
                {unlockBusy ? 'Deriving key & verifying...' : 'Unlock workspace'}
              </Button>

              <div className="rounded-md border border-border bg-surface-secondary/70 p-3 text-[11px] leading-relaxed text-text-secondary">
                <strong>Recovery notice:</strong> Passphrases are never stored and cannot be reset. If you forget your passphrase, existing encrypted data cannot be recovered.
              </div>

              <div className="border-t border-border pt-3 text-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setUnlockError('')
                    setMode('create')
                  }}
                >
                  <Plus className="h-4 w-4" /> Create another workspace
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="auth-name">Full name</Label>
                <Input
                  id="auth-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ritesh Parmar"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email address (local identifier)</Label>
                <Input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-create-passphrase">Private passphrase</Label>
                  <span className="text-[11px] font-medium text-text-secondary">
                    {strength.label}
                  </span>
                </div>
                <div className="relative">
                  <Input
                    id="auth-create-passphrase"
                    type={showCreatePass ? 'text' : 'password'}
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="At least 10 characters"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePass((v) => !v)}
                    aria-label={showCreatePass ? 'Hide passphrase' : 'Show passphrase'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showCreatePass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1 pt-1" aria-hidden="true">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={cn(
                        'h-1.5 rounded-full transition-ui',
                        strength.score >= step
                          ? strength.score >= 3
                            ? 'bg-success'
                            : 'bg-warning'
                          : 'bg-muted',
                      )}
                    />
                  ))}
                </div>
                {strength.hints.length > 0 && passphrase.length > 0 ? (
                  <p className="text-[11px] text-text-secondary">{strength.hints[0]}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="auth-confirm-passphrase">Confirm passphrase</Label>
                <Input
                  id="auth-confirm-passphrase"
                  type={showCreatePass ? 'text' : 'password'}
                  value={confirmPassphrase}
                  onChange={(e) => setConfirmPassphrase(e.target.value)}
                  placeholder="Re-enter your passphrase"
                />
              </div>

              {legacyInventory ? (
                <div className="space-y-2.5 rounded-md border border-brand-blue/30 bg-soft/60 p-3 text-xs">
                  <p className="font-semibold text-foreground">
                    Existing local records found ({legacyInventory.totalRecords} items)
                  </p>
                  <p className="text-text-secondary">
                    {legacyInventory.counts.task} tasks · {legacyInventory.counts.project} projects ·{' '}
                    {legacyInventory.counts.note} notes · {legacyInventory.counts.client} clients
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={migrateLegacy}
                        onChange={(e) => setMigrateLegacy(e.target.checked)}
                        className="h-4 w-4 rounded border-border accent-[var(--brand-teal)]"
                      />
                      Encrypt &amp; migrate into this workspace
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={downloadPreMigrationExport}
                    >
                      <Download className="h-3.5 w-3.5" /> Export first
                    </Button>
                  </div>
                </div>
              ) : null}

              {createError ? (
                <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
                  {createError}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={createBusy}>
                <KeyRound className="h-4 w-4" />
                {createBusy ? 'Encrypting workspace...' : 'Create encrypted workspace'}
              </Button>

              {workspaces.length > 0 ? (
                <div className="border-t border-border pt-3 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCreateError('')
                      setMode('unlock')
                    }}
                  >
                    Back to unlock existing workspace
                  </Button>
                </div>
              ) : null}
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
