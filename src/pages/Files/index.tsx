import { BookOpen, DatabaseBackup, Download, ExternalLink, FileArchive, HardDrive, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { localDb } from '@/lib/storage/local-db'
import type { BackupSnapshotRow } from '@/lib/storage/types'
import { formatShortDate } from '@/lib/workspace-utils'
import { useAuth } from '@/providers/AuthProvider'
import { useWorkspace } from '@/providers/WorkspaceProvider'

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function FilesPage() {
  const { activeWorkspace } = useAuth()
  const {
    tasks,
    projects,
    notes,
    learningResources,
    lastBackupAt,
    triggerManualSnapshot,
  } = useWorkspace()

  const [snapshots, setSnapshots] = useState<BackupSnapshotRow[]>([])
  const [creatingSnapshot, setCreatingSnapshot] = useState(false)

  useEffect(() => {
    if (!activeWorkspace?.id) return
    let cancelled = false
    void (async () => {
      const list = await localDb.backup_snapshots
        .where('workspaceId')
        .equals(activeWorkspace.id)
        .reverse()
        .sortBy('createdAt')
      if (!cancelled) setSnapshots(list)
    })()
    return () => {
      cancelled = true
    }
  }, [activeWorkspace?.id, lastBackupAt])

  const handleCreateSnapshot = async () => {
    setCreatingSnapshot(true)
    try {
      await triggerManualSnapshot()
      toast.success('Encrypted backup snapshot created')
    } catch {
      toast.error('Could not create backup snapshot')
    } finally {
      setCreatingSnapshot(false)
    }
  }

  const handleExportWorkspaceJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspace: activeWorkspace?.name ?? 'MyWorkHub',
      tasks,
      projects,
      notes,
      learningResources,
    }
    downloadTextFile(
      `myworkhub-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
    )
    toast.success('Workspace JSON exported')
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5">
      <PageHeader
        title="Files & Backups"
        description="Manage encrypted workspace snapshots, exports, and saved reference links."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportWorkspaceJson}>
              <Download className="h-4 w-4" />
              Export JSON
            </Button>
            <Button size="sm" onClick={handleCreateSnapshot} disabled={creatingSnapshot}>
              <Plus className="h-4 w-4" />
              {creatingSnapshot ? 'Creating...' : 'Create snapshot'}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <DatabaseBackup className="h-4 w-4 text-primary" />
              <h2 className="text-section-title text-foreground">Encrypted Backup Snapshots</h2>
            </div>
            <span className="text-[12px] text-text-muted">{snapshots.length} stored locally</span>
          </div>

          {snapshots.length === 0 ? (
            <EmptyState
              icon={FileArchive}
              title="No snapshots yet"
              description="Snapshots are created automatically when you update data, or you can create one manually."
              className="py-8"
            />
          ) : (
            <ul className="divide-y divide-border">
              {snapshots.map((snap) => (
                <li key={snap.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">
                      {snap.auto ? 'Automatic snapshot' : 'Manual snapshot'} · {snap.recordCount} records
                    </p>
                    <p className="text-meta">
                      {formatShortDate(snap.createdAt)} · Checksum {snap.checksum.slice(0, 10)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      downloadTextFile(
                        `myworkhub-snapshot-${snap.createdAt.slice(0, 10)}.json`,
                        snap.encryptedPayload,
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-primary" />
              <h2 className="text-section-title text-foreground">Saved Reference Resources</h2>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/learning">Open Learning</Link>
            </Button>
          </div>

          {learningResources.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No reference files or links"
              description="Add learning resources, docs, or bookmarks in the Learning module to access them here."
              className="py-8"
              action={
                <Button asChild variant="outline" size="sm">
                  <Link to="/learning">Add resource</Link>
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border">
              {learningResources.map((res) => (
                <li key={res.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{res.title}</p>
                    <p className="truncate text-meta">
                      {res.category} · Added {formatShortDate(res.createdAt)}
                    </p>
                  </div>
                  {res.url ? (
                    <Button asChild variant="ghost" size="sm">
                      <a href={res.url} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </a>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
