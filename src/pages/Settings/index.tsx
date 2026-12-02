import {
  Database,
  Download,
  FolderOutput,
  History,
  KeyRound,
  Lock,
  LogIn,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useSidebar } from '@/hooks/useSidebar'
import {
  buildEncryptedBackupEnvelope,
  importEncryptedBackupAsNewWorkspace,
  inspectEncryptedBackup,
  isFileSystemBackupSupported,
  listLocalSnapshots,
  restoreLocalSnapshot,
  saveEncryptedBackupToDirectory,
  type BackupInspection,
} from '@/lib/backup/backup-service'
import { APP_FULL_NAME, APP_NAME, APP_TAGLINE } from '@/lib/constants'
import { evaluatePassphrase } from '@/lib/crypto/passphrase-policy'
import { formatGoogleAuthError } from '@/lib/firebase'
import {
  clearLegacyPlaintextStorage,
  getLegacyMigrationStatus,
} from '@/lib/migration/legacy-migration'
import type { AppSettings } from '@/lib/settings'
import type { BackupSnapshotRow, MigrationStatusRow } from '@/lib/storage/types'
import { PRIORITIES, formatDisplayDate } from '@/lib/workspace-utils'
import { useAuth } from '@/providers/AuthProvider'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority } from '@/types'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { collapsed, setCollapsed } = useSidebar()
  const {
    activeWorkspace,
    activeKey,
    isGuest,
    firebaseConfigured,
    enterGuestMode,
    signInWithGoogle,
    lockWorkspace,
    updateWorkspaceMetadata,
    rotatePassphrase,
    deleteActiveWorkspace,
    refreshWorkspaces,
  } = useAuth()
  const workspace = useWorkspace()
  const fileRef = useRef<HTMLInputElement>(null)

  const settings = workspace.privateSettings
  const [mounted, setMounted] = useState(false)
  const [storageInfo, setStorageInfo] = useState<{ usageMb?: string; quotaMb?: string }>({})
  const [snapshots, setSnapshots] = useState<BackupSnapshotRow[]>([])
  const [migrationStatus, setMigrationStatus] = useState<MigrationStatusRow | null>(null)

  // Passphrase rotation state
  const [currentPass, setCurrentPass] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [rotating, setRotating] = useState(false)
  const newPassStrength = useMemo(() => evaluatePassphrase(newPass), [newPass])

  // Import encrypted backup state
  const [importRaw, setImportRaw] = useState<string | null>(null)
  const [importPreview, setImportPreview] = useState<BackupInspection | null>(null)
  const [importPassphrase, setImportPassphrase] = useState('')
  const [importing, setImporting] = useState(false)

  // Confirmations
  const [restoreSnapTarget, setRestoreSnapTarget] = useState<BackupSnapshotRow | null>(null)
  const [clearLegacyOpen, setClearLegacyOpen] = useState(false)
  const [deleteWsOpen, setDeleteWsOpen] = useState(false)
  const [deleteWsText, setDeleteWsText] = useState('')

  const loadSecurityMeta = useCallback(async () => {
    if (!activeWorkspace) return
    const [snaps, mig] = await Promise.all([
      listLocalSnapshots(activeWorkspace.id),
      getLegacyMigrationStatus(),
    ])
    setSnapshots(snaps)
    setMigrationStatus(mig)
  }, [activeWorkspace])

  useEffect(() => {
    setMounted(true)
    void loadSecurityMeta()

    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      void navigator.storage
        .estimate()
        .then((est) => {
          const usageMb =
            typeof est.usage === 'number' ? (est.usage / (1024 * 1024)).toFixed(2) : undefined
          const quotaMb =
            typeof est.quota === 'number' ? (est.quota / (1024 * 1024)).toFixed(0) : undefined
          setStorageInfo({ usageMb, quotaMb })
        })
        .catch(() => {})
    }
  }, [loadSecurityMeta, workspace.lastBackupAt])

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    workspace.updatePrivateSettings({ [key]: value })
    if (key === 'profileName' && typeof value === 'string' && value.trim()) {
      void updateWorkspaceMetadata({ name: value.trim() })
    }
  }

  const totalRecords =
    workspace.tasks.length +
    workspace.projects.length +
    workspace.inbox.length +
    workspace.notes.length +
    workspace.clients.length +
    workspace.courses.length +
    workspace.skills.length +
    workspace.studySessions.length +
    workspace.goals.length +
    workspace.habits.length +
    workspace.journalEntries.length +
    workspace.calendarEvents.length +
    workspace.learningResources.length

  const handleExportEncrypted = async () => {
    if (!activeWorkspace || !activeKey || !workspace.repository) return
    try {
      const envelope = await buildEncryptedBackupEnvelope({
        workspace: activeWorkspace,
        key: activeKey,
        repository: workspace.repository,
      })
      const json = JSON.stringify(envelope, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `myworkhub-${activeWorkspace.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.mwhbackup.json`
      anchor.click()
      URL.revokeObjectURL(url)
      toast.success('Encrypted backup exported')
    } catch {
      toast.error('Failed to export encrypted backup')
    }
  }

  const handleSaveToDirectory = async () => {
    if (!activeWorkspace || !activeKey || !workspace.repository) return
    try {
      const picker = (
        window as Window & { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> }
      ).showDirectoryPicker
      if (!picker) return
      const dirHandle = await picker()
      const envelope = await buildEncryptedBackupEnvelope({
        workspace: activeWorkspace,
        key: activeKey,
        repository: workspace.repository,
      })
      const filename = `myworkhub-backup-${new Date().toISOString().slice(0, 10)}.mwhbackup.json`
      await saveEncryptedBackupToDirectory(dirHandle, filename, JSON.stringify(envelope, null, 2))
      toast.success(`Encrypted backup saved to selected folder (${filename})`)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      toast.error(err instanceof Error ? err.message : 'Could not write to selected folder')
    }
  }

  const handleImportFile = async (file: File) => {
    try {
      const raw = await file.text()
      const preview = await inspectEncryptedBackup(raw)
      setImportRaw(raw)
      setImportPreview(preview)
      setImportPassphrase('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid encrypted backup file')
    }
  }

  const handleConfirmImport = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!importRaw || !importPassphrase) return
    setImporting(true)
    try {
      const result = await importEncryptedBackupAsNewWorkspace({
        rawJson: importRaw,
        passphrase: importPassphrase,
      })
      await refreshWorkspaces()
      setImportRaw(null)
      setImportPreview(null)
      setImportPassphrase('')
      toast.success(
        `Restored "${result.workspace.name}" (${result.restoredCount} records). Switch workspace to unlock it.`,
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not decrypt backup')
    } finally {
      setImporting(false)
    }
  }

  const handleRotatePassphrase = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!currentPass) {
      toast.error('Enter your current passphrase')
      return
    }
    if (!newPassStrength.valid) {
      toast.error('New passphrase does not meet security policy')
      return
    }
    if (newPass !== confirmPass) {
      toast.error('New passphrases do not match')
      return
    }
    setRotating(true)
    try {
      await rotatePassphrase(currentPass, newPass)
      setCurrentPass('')
      setNewPass('')
      setConfirmPass('')
      await loadSecurityMeta()
      toast.success('Passphrase rotated and all records re-encrypted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Passphrase rotation failed')
    } finally {
      setRotating(false)
    }
  }

  const handleRestoreSnapshot = async () => {
    if (!restoreSnapTarget || !activeWorkspace || !activeKey || !workspace.repository) return
    try {
      const count = await restoreLocalSnapshot({
        snapshotId: restoreSnapTarget.id,
        workspace: activeWorkspace,
        key: activeKey,
        repository: workspace.repository,
      })
      setRestoreSnapTarget(null)
      await workspace.reloadFromStorage()
      await loadSecurityMeta()
      toast.success(`Restored ${count} records from snapshot`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Snapshot restore failed')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <PageHeader
        title="Settings"
        description="Manage your profile, appearance, workspace defaults, and encrypted security."
        badge="AES-256-GCM"
      />

      {/* 1. Profile */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-section-title text-foreground">Profile</h2>
        <p className="mt-0.5 text-meta">Displayed in the sidebar, header menu, and greeting.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={settings.profileName}
              onChange={(event) => update('profileName', event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              value={settings.profileEmail}
              onChange={(event) => update('profileEmail', event.target.value)}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="profile-role">Role</Label>
            <Input
              id="profile-role"
              value={settings.profileRole}
              onChange={(event) => update('profileRole', event.target.value)}
            />
          </div>
        </div>
      </section>

      {/* 2. Security & Privacy */}
      <section className="space-y-5 rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-blue" />
            <div>
              <h2 className="text-section-title text-foreground">Security &amp; Privacy</h2>
              <p className="text-meta">
                Passphrase rotation, auto-lock, encrypted backups, and workspace isolation.
              </p>
            </div>
          </div>
          {isGuest ? (
            <Button type="button" variant="outline" size="sm" onClick={() => void enterGuestMode()}>
              Reset guest visit
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={lockWorkspace}>
              <Lock className="h-3.5 w-3.5" /> Lock now
            </Button>
          )}
        </div>

        {isGuest ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/35 bg-warning/10 p-3.5 text-xs text-foreground">
            <p className="min-w-0 flex-1 leading-relaxed">
              <strong>Temporary Guest Session:</strong> You are visiting MyWorkHub as a guest user. This session is temporary for exploring the site, and its ephemeral encryption key lives only in memory for this visit.
            </p>
            {firebaseConfigured ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  void signInWithGoogle(false)
                    .then(() => toast.success('Signed in with Google'))
                    .catch((err) => toast.error(formatGoogleAuthError(err)))
                }}
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in with Google
              </Button>
            ) : null}
          </div>
        ) : null}

        {/* Workspace profile info */}
        {activeWorkspace ? (
          <div className="grid gap-3 rounded-md border border-border bg-surface-secondary/60 p-3.5 text-meta sm:grid-cols-3">
            <div>
              <p className="text-label">Workspace ID</p>
              <p className="mt-1 truncate font-mono text-[11px] text-foreground">
                {activeWorkspace.id}
              </p>
            </div>
            <div>
              <p className="text-label">KDF</p>
              <p className="mt-1 text-foreground">
                PBKDF2-SHA256 ({activeWorkspace.kdf.iterations.toLocaleString()} iter)
              </p>
            </div>
            <div>
              <p className="text-label">Last unlocked</p>
              <p className="mt-1 text-foreground">
                {activeWorkspace.lastUnlockedAt
                  ? formatDisplayDate(activeWorkspace.lastUnlockedAt)
                  : 'Current session'}
              </p>
            </div>
          </div>
        ) : null}

        {/* Auto-lock & Retention */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="security-autolock">Auto-lock inactivity timeout</Label>
            <Select
              id="security-autolock"
              value={String(activeWorkspace?.autoLockMinutes ?? 15)}
              onChange={(e) => {
                const mins = Number(e.target.value)
                void updateWorkspaceMetadata({ autoLockMinutes: mins })
                toast.success(mins === 0 ? 'Auto-lock disabled' : `Auto-lock set to ${mins} min`)
              }}
            >
              <option value="5">5 minutes</option>
              <option value="15">15 minutes (Recommended)</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
              <option value="0">Manual lock only</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="security-retention">Automatic snapshot retention</Label>
            <Select
              id="security-retention"
              value={String(activeWorkspace?.backupRetention ?? 7)}
              onChange={(e) => {
                const count = Number(e.target.value)
                void updateWorkspaceMetadata({ backupRetention: count })
                toast.success(`Snapshot retention set to ${count}`)
              }}
            >
              <option value="5">Keep latest 5 snapshots</option>
              <option value="7">Keep latest 7 snapshots</option>
              <option value="10">Keep latest 10 snapshots</option>
            </Select>
          </div>
        </div>

        {/* Change Passphrase (Key Rotation) — only for persistent passphrase accounts */}
        {!isGuest && activeWorkspace?.authProvider !== 'google' ? (
          <form
            onSubmit={handleRotatePassphrase}
            className="space-y-3 rounded-md border border-border bg-surface-secondary/50 p-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-brand-blue" />
              <p className="text-card-title text-foreground">Change passphrase (full key rotation)</p>
            </div>
            <p className="text-meta">
              Re-encrypts all records with a fresh salt and new AES-256-GCM key after verifying your current passphrase.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="rot-current">Current passphrase</Label>
                <Input
                  id="rot-current"
                  type="password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rot-new">New passphrase ({newPassStrength.label})</Label>
                <Input
                  id="rot-new"
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rot-confirm">Confirm new passphrase</Label>
                <Input
                  id="rot-confirm"
                  type="password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" size="sm" disabled={rotating}>
              {rotating ? 'Rotating keys & re-encrypting...' : 'Rotate passphrase'}
            </Button>
          </form>
        ) : null}

        {/* Encrypted Backup & Snapshots */}
        <div className="space-y-3 rounded-md border border-border bg-surface-secondary/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-blue" />
              <p className="text-card-title text-foreground">Encrypted backups &amp; snapshots</p>
            </div>
            <Badge variant="outline">{totalRecords} records</Badge>
          </div>

          <p className="text-meta">
            Last automatic snapshot:{' '}
            {workspace.lastBackupAt
              ? new Date(workspace.lastBackupAt).toLocaleString()
              : snapshots[0]
                ? new Date(snapshots[0].createdAt).toLocaleString()
                : 'None yet'}
            {storageInfo.usageMb ? ` · ${storageInfo.usageMb} MB browser storage used` : ''}
          </p>
          {workspace.lastBackupError ? (
            <p className="text-xs text-danger">{workspace.lastBackupError}</p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => void handleExportEncrypted()}>
              <Download className="h-3.5 w-3.5" /> Export encrypted backup
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" /> Import encrypted backup
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                await workspace.triggerManualSnapshot()
                await loadSecurityMeta()
                toast.success('Encrypted snapshot saved')
              }}
            >
              <History className="h-3.5 w-3.5" /> Snapshot now
            </Button>
            {isFileSystemBackupSupported() ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleSaveToDirectory()}
              >
                <FolderOutput className="h-3.5 w-3.5" /> Save to folder
              </Button>
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json,.mwhbackup.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void handleImportFile(file)
                event.target.value = ''
              }}
            />
          </div>

          {snapshots.length > 0 ? (
            <div className="space-y-1.5 pt-2">
              <p className="text-label">Local snapshots ({snapshots.length})</p>
              <ul className="divide-y divide-border rounded-md border border-border bg-card">
                {snapshots.slice(0, 5).map((snap) => (
                  <li
                    key={snap.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-medium text-foreground">
                        {new Date(snap.createdAt).toLocaleString()}
                      </span>
                      <span className="ml-2 text-meta">
                        {snap.recordCount} records · {snap.auto ? 'Auto' : 'Manual'}
                      </span>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setRestoreSnapTarget(snap)}
                    >
                      Restore
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-[11px] leading-relaxed text-text-secondary">
            Automatic snapshots are stored in this browser only and do not protect against device loss or clearing browser storage. Export an encrypted backup file for off-device safety.
          </p>
        </div>

        {/* Migration status */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-secondary/50 p-4 text-xs">
          <div>
            <p className="font-medium text-foreground">
              Legacy plaintext migration:{' '}
              <span className="capitalize">{migrationStatus?.status ?? 'Not needed'}</span>
            </p>
            <p className="mt-0.5 text-meta">
              Original localStorage records are preserved until you explicitly remove them.
            </p>
          </div>
          {migrationStatus?.status === 'completed' ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setClearLegacyOpen(true)}
            >
              Remove legacy plaintext
            </Button>
          ) : null}
        </div>

        {/* Security limitations notice (Section 14) */}
        <div className="rounded-md border border-border bg-surface-secondary/50 p-3.5 text-[11px] leading-relaxed text-text-secondary">
          <p className="font-semibold text-foreground">Security model &amp; limitations</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Email is a local workspace identifier only (not verified, no cloud sync or auth).</li>
            <li>Lost passphrases cannot be reset or recovered to decrypt existing data.</li>
            <li>Client-side encryption protects data at rest, not against malicious scripts running while unlocked.</li>
          </ul>
        </div>

        {/* Delete / Clear Workspace */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="text-card-title text-danger">
              {isGuest ? 'Clear temporary guest data' : 'Delete active workspace'}
            </p>
            <p className="text-meta">
              {isGuest
                ? 'Wipes temporary guest tasks, notes, projects, and snapshots and starts a fresh guest visit.'
                : 'Permanently deletes this workspace, its encrypted records, and its local snapshots.'}
            </p>
          </div>
          {isGuest ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                void enterGuestMode()
                toast.success('Guest workspace cleared')
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear guest data
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setDeleteWsText('')
                setDeleteWsOpen(true)
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete workspace
            </Button>
          )}
        </div>
      </section>

      {/* 3. Appearance */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-section-title text-foreground">Appearance</h2>
        <p className="mt-0.5 text-meta">Theme, density, sidebar layout, and motion preferences.</p>

        <div className="mt-4 space-y-4">
          <div>
            <p className="text-label mb-2">Theme</p>
            <div className="flex flex-wrap gap-2">
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <Button
                  key={mode}
                  type="button"
                  variant={mounted && theme === mode ? 'default' : 'outline'}
                  size="sm"
                  className="capitalize"
                  onClick={() => setTheme(mode)}
                >
                  {mode}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface-secondary/60 px-4 py-3">
            <div>
              <p className="text-[13px] font-medium text-foreground">Compact density</p>
              <p className="text-meta">Prefer tighter spacing across lists and cards.</p>
            </div>
            <Switch
              checked={settings.compactMode}
              onCheckedChange={(checked) => update('compactMode', checked)}
              aria-label="Compact density"
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface-secondary/60 px-4 py-3">
            <div>
              <p className="text-[13px] font-medium text-foreground">Collapse desktop sidebar</p>
              <p className="text-meta">Keep the primary navigation rail in compact icon mode.</p>
            </div>
            <Switch
              checked={collapsed}
              onCheckedChange={setCollapsed}
              aria-label="Collapse desktop sidebar"
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface-secondary/60 px-4 py-3">
            <div>
              <p className="text-[13px] font-medium text-foreground">Reduce motion</p>
              <p className="text-meta">Minimize non-essential transitions alongside OS settings.</p>
            </div>
            <Switch
              checked={settings.reducedMotion}
              onCheckedChange={(checked) => update('reducedMotion', checked)}
              aria-label="Reduce motion"
            />
          </div>
        </div>
      </section>

      {/* 4. Workspace Preferences */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-section-title text-foreground">Workspace</h2>
        <p className="mt-0.5 text-meta">Default formats and module views encrypted with your workspace.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-date-format">Date format</Label>
            <Select
              id="settings-date-format"
              value={settings.dateFormat}
              onChange={(event) =>
                update('dateFormat', event.target.value as AppSettings['dateFormat'])
              }
            >
              <option value="en-IN">DD MMM YYYY (29 Nov 2026)</option>
              <option value="en-US">MMM DD, YYYY (Nov 29, 2026)</option>
              <option value="iso">ISO (2026-11-29)</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-week-start">Week start day</Label>
            <Select
              id="settings-week-start"
              value={settings.weekStart}
              onChange={(event) =>
                update('weekStart', event.target.value as AppSettings['weekStart'])
              }
            >
              <option value="monday">Monday</option>
              <option value="sunday">Sunday</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-task-view">Default task view</Label>
            <Select
              id="settings-task-view"
              value={settings.defaultTaskView}
              onChange={(event) =>
                update('defaultTaskView', event.target.value as AppSettings['defaultTaskView'])
              }
            >
              <option value="list">List</option>
              <option value="kanban">Kanban board</option>
              <option value="calendar">Calendar</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-cal-view">Default calendar view</Label>
            <Select
              id="settings-cal-view"
              value={settings.defaultCalendarView}
              onChange={(event) =>
                update(
                  'defaultCalendarView',
                  event.target.value as AppSettings['defaultCalendarView'],
                )
              }
            >
              <option value="month">Month</option>
              <option value="week">Week</option>
              <option value="day">Day</option>
              <option value="agenda">Agenda</option>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="default-priority">Default task priority</Label>
            <Select
              id="default-priority"
              value={settings.defaultTaskPriority}
              onChange={(event) =>
                update('defaultTaskPriority', event.target.value as Priority)
              }
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </section>

      {/* 5. Notifications */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-section-title text-foreground">Notifications</h2>
        <p className="mt-0.5 text-meta">In-app reminder preferences stored locally.</p>
        <div className="mt-4 space-y-2.5">
          {(
            [
              ['notificationsEnabled', 'Enable in-app notifications', 'Show overdue, due-today, and inbox triage indicators in the header.'],
              ['emailDigest', 'Email digest preference', 'Local preference only — no external emails are sent.'],
              ['reminderSound', 'Reminder sound', 'Play subtle audio cue for local timer/reminder alerts when supported.'],
            ] as const
          ).map(([key, title, helper]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface-secondary/60 px-4 py-3"
            >
              <div>
                <p className="text-[13px] font-medium text-foreground">{title}</p>
                <p className="text-meta">{helper}</p>
              </div>
              <Switch
                checked={settings[key]}
                onCheckedChange={(checked) => update(key, checked)}
                aria-label={title}
              />
            </div>
          ))}
        </div>
      </section>

      {/* 6. About */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-section-title text-foreground">About {APP_NAME}</h2>
          <Badge variant="mint">v0.6.0</Badge>
        </div>
        <p className="mt-2 text-body text-text-secondary">{APP_TAGLINE}</p>
        <p className="mt-0.5 text-meta">{APP_FULL_NAME}</p>
      </section>

      {/* Import Encrypted Backup Dialog */}
      <Dialog
        open={Boolean(importPreview)}
        onOpenChange={(open) => {
          if (!open) {
            setImportPreview(null)
            setImportRaw(null)
            setImportPassphrase('')
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Import encrypted backup</DialogTitle>
            <DialogDescription>
              Restores into a new isolated workspace without overwriting your active workspace.
            </DialogDescription>
          </DialogHeader>
          {importPreview ? (
            <form onSubmit={handleConfirmImport} className="space-y-4">
              <div className="rounded-md border border-border bg-surface-secondary/60 p-3 text-xs space-y-1">
                <p>
                  <strong>Workspace:</strong> {importPreview.workspaceName} ({importPreview.workspaceEmail})
                </p>
                <p>
                  <strong>Records:</strong> {importPreview.recordCount}
                </p>
                <p>
                  <strong>Exported:</strong> {new Date(importPreview.exportedAt).toLocaleString()}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="import-passphrase">Original backup passphrase</Label>
                <Input
                  id="import-passphrase"
                  type="password"
                  value={importPassphrase}
                  onChange={(e) => setImportPassphrase(e.target.value)}
                  placeholder="Enter passphrase used to create this backup"
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setImportPreview(null)
                    setImportRaw(null)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={importing || !importPassphrase}>
                  {importing ? 'Decrypting & restoring...' : 'Restore into new workspace'}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Restore Snapshot Confirmation */}
      <ConfirmationDialog
        open={Boolean(restoreSnapTarget)}
        onOpenChange={(open) => !open && setRestoreSnapTarget(null)}
        title="Restore from snapshot?"
        description={
          restoreSnapTarget
            ? `This will restore ${restoreSnapTarget.recordCount} records from ${new Date(restoreSnapTarget.createdAt).toLocaleString()} into your active workspace.`
            : ''
        }
        confirmLabel="Restore snapshot"
        destructive
        onConfirm={() => void handleRestoreSnapshot()}
      />

      {/* Clear Legacy Plaintext Confirmation */}
      <ConfirmationDialog
        open={clearLegacyOpen}
        onOpenChange={setClearLegacyOpen}
        title="Remove legacy plaintext storage?"
        description="Your data has been migrated to encrypted storage. This removes the old unencrypted localStorage keys and legacy database."
        confirmLabel="Remove plaintext"
        destructive
        onConfirm={() => {
          void clearLegacyPlaintextStorage().then(() => {
            toast.success('Legacy plaintext storage removed')
          })
        }}
      />

      {/* Delete Workspace Strong Confirmation */}
      <Dialog open={deleteWsOpen} onOpenChange={setDeleteWsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-danger">
              <ShieldAlert className="h-4 w-4" /> Delete active workspace?
            </DialogTitle>
            <DialogDescription>
              This permanently erases <strong>{activeWorkspace?.name}</strong>, all {totalRecords} encrypted records, and all local snapshots. Type <strong>DELETE</strong> to confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-del-ws">Type DELETE to confirm</Label>
            <Input
              id="confirm-del-ws"
              value={deleteWsText}
              onChange={(e) => setDeleteWsText(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteWsOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteWsText.trim().toUpperCase() !== 'DELETE'}
              onClick={() => {
                setDeleteWsOpen(false)
                void deleteActiveWorkspace().then(() => {
                  toast.success('Workspace deleted')
                })
              }}
            >
              Permanently delete workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
