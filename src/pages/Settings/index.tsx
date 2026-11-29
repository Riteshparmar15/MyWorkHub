import { Database, Download, RotateCcw, ShieldAlert, Upload } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { APP_FULL_NAME, APP_NAME, APP_TAGLINE } from '@/lib/constants'
import { loadWorkspaceSnapshot, seedDatabase } from '@/lib/db'
import { defaultSettings, loadSettings, saveSettings, type AppSettings } from '@/lib/settings'
import { PRIORITIES } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority, WorkspaceSnapshot } from '@/types'

const snapshotSchema = z.object({
  version: z.number().optional(),
  exportedAt: z.string().optional(),
  tasks: z.array(z.record(z.string(), z.unknown())),
  projects: z.array(z.record(z.string(), z.unknown())),
  inbox: z.array(z.record(z.string(), z.unknown())),
  notes: z.array(z.record(z.string(), z.unknown())),
  clients: z.array(z.record(z.string(), z.unknown())),
  courses: z.array(z.record(z.string(), z.unknown())),
  skills: z.array(z.record(z.string(), z.unknown())),
  studySessions: z.array(z.record(z.string(), z.unknown())),
  goals: z.array(z.record(z.string(), z.unknown())),
  habits: z.array(z.record(z.string(), z.unknown())),
  journalEntries: z.array(z.record(z.string(), z.unknown())),
  settings: z.record(z.string(), z.unknown()).optional(),
})

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { collapsed, setCollapsed } = useSidebar()
  const workspace = useWorkspace()
  const fileRef = useRef<HTMLInputElement>(null)

  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [mounted, setMounted] = useState(false)
  const [storageInfo, setStorageInfo] = useState<{ usageMb?: string; quotaMb?: string }>({})

  const [pendingImport, setPendingImport] = useState<WorkspaceSnapshot | null>(null)
  const [resetDemoOpen, setResetDemoOpen] = useState(false)
  const [clearAllOpen, setClearAllOpen] = useState(false)
  const [clearConfirmText, setClearConfirmText] = useState('')

  useEffect(() => {
    setSettings(loadSettings())
    setMounted(true)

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
  }, [])

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value }
      saveSettings(next)
      return next
    })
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
    workspace.journalEntries.length

  const exportJson = () => {
    const snapshot: WorkspaceSnapshot = {
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks: workspace.tasks,
      projects: workspace.projects,
      inbox: workspace.inbox,
      notes: workspace.notes,
      clients: workspace.clients,
      courses: workspace.courses,
      skills: workspace.skills,
      studySessions: workspace.studySessions,
      goals: workspace.goals,
      habits: workspace.habits,
      journalEntries: workspace.journalEntries,
      settings: {
        profileName: settings.profileName,
        profileEmail: settings.profileEmail,
        profileRole: settings.profileRole,
        defaultTaskPriority: settings.defaultTaskPriority,
        notificationsEnabled: settings.notificationsEnabled,
        emailDigest: settings.emailDigest,
        reminderSound: settings.reminderSound,
        compactMode: settings.compactMode,
        showDemoBadges: settings.showDemoBadges,
      },
    }
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `myworkhub-backup-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    toast.success('Workspace backup exported as JSON')
  }

  const handleFileSelected = async (file: File) => {
    try {
      const text = await file.text()
      const raw = JSON.parse(text)
      const parsed = snapshotSchema.safeParse(raw)
      if (!parsed.success) {
        toast.error('Invalid backup format', {
          description: 'The selected JSON file does not match the MyWorkHub snapshot schema.',
        })
        return
      }
      setPendingImport(raw as WorkspaceSnapshot)
    } catch {
      toast.error('Could not read that JSON file')
    }
  }

  const confirmImport = () => {
    if (!pendingImport) return
    workspace.replaceWorkspace(pendingImport)
    if (pendingImport.settings) {
      const next = { ...defaultSettings, ...pendingImport.settings }
      setSettings(next)
      saveSettings(next)
    }
    setPendingImport(null)
    toast.success('Workspace restored from backup')
  }

  const handleClearAll = () => {
    if (clearConfirmText.trim().toUpperCase() !== 'CLEAR') return
    workspace.replaceWorkspace({
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks: [],
      projects: [],
      inbox: [],
      notes: [],
      clients: [],
      courses: [],
      skills: [],
      studySessions: [],
      goals: [],
      habits: [],
      journalEntries: [],
    })
    try {
      localStorage.removeItem('myworkhub.calendar.events.v1')
      localStorage.removeItem('myworkhub.myday.blocks.v1')
      localStorage.removeItem('myworkhub.myday.notes.v1')
      localStorage.removeItem('myworkhub.learning.resources.v1')
      localStorage.removeItem('myworkhub.notifications.state.v1')
    } catch {
      // Ignore storage errors
    }
    setClearConfirmText('')
    setClearAllOpen(false)
    toast.success('All workspace records cleared')
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <PageHeader
        title="Settings"
        description="Manage your profile, appearance, workspace defaults, notifications, and local backups."
        badge="Local-first"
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

      {/* 2. Appearance */}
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

      {/* 3. Workspace */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-section-title text-foreground">Workspace</h2>
        <p className="mt-0.5 text-meta">Default formats and module views saved to this browser.</p>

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

      {/* 4. Notifications */}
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

      {/* 5. Data & Privacy */}
      <section className="rounded-lg border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-section-title text-foreground">Data &amp; Privacy</h2>
            <p className="mt-0.5 text-meta">
              All records live in this browser&apos;s IndexedDB and localStorage. Export backups regularly.
            </p>
          </div>
          <Badge variant="outline">{totalRecords} total records</Badge>
        </div>

        <div className="mt-4 rounded-md border border-border bg-surface-secondary/60 p-3.5 text-meta">
          <div className="flex flex-wrap items-center gap-2 text-foreground">
            <Database className="h-4 w-4 text-brand-blue" />
            <span className="font-medium">Local storage status</span>
            {storageInfo.usageMb ? (
              <span className="ml-auto text-meta">
                {storageInfo.usageMb} MB used
                {storageInfo.quotaMb ? ` of ${storageInfo.quotaMb} MB quota` : ''}
              </span>
            ) : null}
          </div>
          <p className="mt-2">
            {workspace.tasks.length} tasks · {workspace.projects.length} projects ·{' '}
            {workspace.notes.length} notes · {workspace.clients.length} clients ·{' '}
            {workspace.journalEntries.length} journal entries
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={exportJson}>
            <Download className="h-4 w-4" /> Export backup (JSON)
          </Button>
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import backup (JSON)
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setResetDemoOpen(true)}
          >
            <RotateCcw className="h-4 w-4" /> Restore demo data
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              setClearConfirmText('')
              setClearAllOpen(true)
            }}
          >
            <ShieldAlert className="h-4 w-4" /> Clear all data
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void handleFileSelected(file)
              event.target.value = ''
            }}
          />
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
        <p className="mt-3 text-meta">
          Local-first personal productivity workspace. Your data stays in your browser unless you export a JSON backup.
        </p>
      </section>

      {/* Import confirmation */}
      <ConfirmationDialog
        open={Boolean(pendingImport)}
        onOpenChange={(open) => !open && setPendingImport(null)}
        title="Restore workspace from backup?"
        description={
          pendingImport
            ? `This will replace your current workspace with ${pendingImport.tasks.length} tasks, ${pendingImport.projects.length} projects, ${pendingImport.notes.length} notes, and ${pendingImport.clients.length} clients from the selected file.`
            : ''
        }
        confirmLabel="Replace & restore"
        destructive
        onConfirm={confirmImport}
      />

      {/* Restore demo confirmation */}
      <ConfirmationDialog
        open={resetDemoOpen}
        onOpenChange={setResetDemoOpen}
        title="Restore demo workspace data?"
        description="This will overwrite all current tasks, projects, notes, clients, learning records, and journal entries with the built-in demo dataset."
        confirmLabel="Restore demo data"
        destructive
        onConfirm={() => {
          void (async () => {
            await seedDatabase()
            const snapshot = await loadWorkspaceSnapshot()
            workspace.replaceWorkspace(snapshot)
            toast.success('Restored demo workspace data')
          })()
        }}
      />

      {/* Strong Clear All Data confirmation */}
      <Dialog open={clearAllOpen} onOpenChange={setClearAllOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear all workspace data?</DialogTitle>
            <DialogDescription>
              This permanently erases all {totalRecords} records stored in this browser. Export a JSON backup first if you want to keep your data. Type <strong>CLEAR</strong> below to confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-clear-input">Type CLEAR to confirm</Label>
            <Input
              id="confirm-clear-input"
              value={clearConfirmText}
              onChange={(event) => setClearConfirmText(event.target.value)}
              placeholder="CLEAR"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setClearAllOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={clearConfirmText.trim().toUpperCase() !== 'CLEAR'}
              onClick={handleClearAll}
            >
              Permanently clear data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
