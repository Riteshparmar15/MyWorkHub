import { Cloud, Keyboard, Lock, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/providers/AuthProvider'
import { useWorkspace } from '@/providers/WorkspaceProvider'

const shortcuts = [
  { keys: 'Ctrl / Cmd + K', action: 'Open global search across tasks, projects, and notes' },
  { keys: 'N', action: 'Quick create a new task from anywhere' },
  { keys: '?', action: 'View keyboard shortcuts dialog' },
]

export function HelpPage() {
  const { activeWorkspace } = useAuth()
  const { cloudSyncStatus, cloudSyncError } = useWorkspace()

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      <PageHeader
        title="Help & Workspace Guide"
        description="Keyboard shortcuts, sync diagnostics, and quick navigation across MyWorkHub."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/settings">Workspace settings</Link>
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" />
            <h2 className="text-section-title text-foreground">Keyboard Shortcuts</h2>
          </div>
          <ul className="divide-y divide-border">
            {shortcuts.map((item) => (
              <li key={item.keys} className="flex items-center justify-between gap-4 py-3">
                <span className="text-[13px] text-text-secondary">{item.action}</span>
                <kbd className="shrink-0 rounded-md border border-border bg-muted px-2 py-1 font-mono text-[11px] font-medium text-foreground">
                  {item.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#16A36A]" />
            <h2 className="text-section-title text-foreground">Security & Sync Status</h2>
          </div>
          <div className="space-y-3 text-[13px] text-text-secondary">
            <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-secondary/60 p-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="font-medium text-foreground">
                  Auth mode: {activeWorkspace?.authProvider === 'google' ? 'Google Sign-In' : 'Local Passphrase'}
                </p>
                <p className="mt-0.5 text-meta">
                  All records are cached locally in encrypted IndexedDB for instant offline access.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-border bg-surface-secondary/60 p-3">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#16A36A]" />
              <div>
                <p className="font-medium text-foreground">
                  Cloud sync: {cloudSyncStatus}
                </p>
                <p className="mt-0.5 text-meta">
                  {cloudSyncError
                    ? cloudSyncError
                    : cloudSyncStatus === 'synced'
                      ? 'Changes automatically sync in real time across your PC and mobile Chrome.'
                      : 'Sign in with Google to enable cross-device Firestore sync.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h2 className="text-section-title text-foreground">Quick Module Links</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Overview', href: '/', desc: 'KPIs, My Tasks, and schedule' },
            { title: 'My Tasks', href: '/tasks', desc: 'List, Kanban, and calendar views' },
            { title: 'Projects', href: '/projects', desc: 'Milestones and task progress' },
            { title: 'Reports', href: '/analytics', desc: 'Productivity charts and trends' },
          ].map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="rounded-lg border border-border bg-surface-secondary/60 p-3 transition-ui hover:border-primary/35 hover:bg-hover"
            >
              <p className="text-[13px] font-semibold text-foreground">{item.title}</p>
              <p className="mt-0.5 text-meta">{item.desc}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
