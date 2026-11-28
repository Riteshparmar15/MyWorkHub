import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { APP_FULL_NAME, APP_NAME, APP_TAGLINE } from '@/lib/constants'
import { loadWorkspaceSnapshot, seedDatabase } from '@/lib/db'
import { defaultSettings, loadSettings, saveSettings, type AppSettings } from '@/lib/settings'
import { PRIORITIES } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Priority, WorkspaceSnapshot } from '@/types'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const workspace = useWorkspace()
  const fileRef = useRef<HTMLInputElement>(null)
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setSettings(loadSettings())
    setMounted(true)
  }, [])

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value }
      saveSettings(next)
      return next
    })
  }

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
      settings,
    }
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `myworkhub-export-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    toast.success('Workspace exported as JSON')
  }

  const importJson = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as WorkspaceSnapshot
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
        throw new Error('Invalid snapshot')
      }
      workspace.replaceWorkspace(parsed)
      if (parsed.settings) {
        const next = { ...defaultSettings, ...parsed.settings }
        setSettings(next)
        saveSettings(next)
      }
      toast.success('Workspace imported')
    } catch {
      toast.error('Could not import that JSON file')
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Settings"
        description="Customize profile, appearance, preferences, and local data controls."
        badge="Local only"
      />

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Shown in the sidebar and header menus.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={settings.profileName}
              onChange={(event) => update('profileName', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              value={settings.profileEmail}
              onChange={(event) => update('profileEmail', event.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="profile-role">Role</Label>
            <Input
              id="profile-role"
              value={settings.profileRole}
              onChange={(event) => update('profileRole', event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Appearance</h2>
        <p className="mt-1 text-sm text-muted-foreground">Light, dark, or follow system preference.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['light', 'dark', 'system'] as const).map((mode) => (
            <Button
              key={mode}
              variant={mounted && theme === mode ? 'default' : 'outline'}
              size="sm"
              className="capitalize"
              onClick={() => setTheme(mode)}
            >
              {mode}
            </Button>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Compact mode</p>
            <p className="text-xs text-muted-foreground">Slightly tighter spacing preference (saved locally).</p>
          </div>
          <Switch
            checked={settings.compactMode}
            onCheckedChange={(checked) => update('compactMode', checked)}
            aria-label="Compact mode"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Workspace preferences</h2>
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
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
                  {priority}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">Show demo badges</p>
              <p className="text-xs text-muted-foreground">Keep “Demo data” labels visible on modules.</p>
            </div>
            <Switch
              checked={settings.showDemoBadges}
              onCheckedChange={(checked) => update('showDemoBadges', checked)}
              aria-label="Show demo badges"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Notifications</h2>
        <div className="mt-4 space-y-3">
          {(
            [
              ['notificationsEnabled', 'Enable notifications', 'Local preference for reminder UI.'],
              ['emailDigest', 'Email digest', 'Demo-only preference. No email is sent.'],
              ['reminderSound', 'Reminder sound', 'Preference stored locally for future use.'],
            ] as const
          ).map(([key, title, helper]) => (
            <div
              key={key}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background/60 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{helper}</p>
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

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <h2 className="text-base font-semibold text-foreground">Data management</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Export or import a JSON snapshot of this browser&apos;s workspace. Data does not sync across devices.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={exportJson}>Export JSON</Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            Import JSON
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              void (async () => {
                await seedDatabase()
                const snapshot = await loadWorkspaceSnapshot()
                workspace.replaceWorkspace(snapshot)
                toast.success('Restored demo workspace data')
              })()
            }}
          >
            Reset demo data
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) void importJson(file)
              event.target.value = ''
            }}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold text-foreground">About {APP_NAME}</h2>
          <Badge variant="mint">v0.6.0</Badge>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{APP_TAGLINE}</p>
        <p className="mt-1 text-sm text-muted-foreground">{APP_FULL_NAME}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          Local-first personal productivity workspace. No backend. No cross-device sync.
        </p>
      </section>
    </div>
  )
}
