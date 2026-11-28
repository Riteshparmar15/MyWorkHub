import { Archive, Inbox, Plus, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { WORKSPACE_DEMO_LABEL } from '@/data/workspace'
import { PRIORITIES, TASK_CATEGORIES, getProjectName } from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { InboxItem, Priority, TaskCategory } from '@/types'

export function InboxPage() {
  const {
    inbox,
    projects,
    captureInbox,
    updateInboxItem,
    convertInboxToTask,
    archiveInboxItem,
    deleteInboxItem,
  } = useWorkspace()

  const [capture, setCapture] = useState('')
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [deletingItem, setDeletingItem] = useState<InboxItem | null>(null)

  const items = useMemo(() => {
    const query = search.trim().toLowerCase()
    return inbox
      .filter((item) => (showArchived ? item.archived : !item.archived))
      .filter((item) => (query ? item.content.toLowerCase().includes(query) : true))
  }, [inbox, search, showArchived])

  const handleCapture = () => {
    const value = capture.trim()
    if (!value) return
    captureInbox(value)
    setCapture('')
    toast.success('Captured to inbox')
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Inbox"
        description="Capture ideas fast, then process them into tasks, projects, or archives."
        badge={WORKSPACE_DEMO_LABEL}
        actions={
          <Button
            variant={showArchived ? 'soft' : 'outline'}
            size="sm"
            onClick={() => setShowArchived((value) => !value)}
          >
            <Archive />
            {showArchived ? 'Showing archived' : 'Show archived'}
          </Button>
        }
      />

      <section className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5">
        <label htmlFor="inbox-capture" className="text-sm font-medium text-foreground">
          Quick capture
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            id="inbox-capture"
            value={capture}
            onChange={(event) => setCapture(event.target.value)}
            placeholder="Type anything — idea, reminder, follow-up..."
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleCapture()
              }
            }}
          />
          <Button onClick={handleCapture} className="sm:w-auto">
            <Plus /> Capture
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Press Enter to capture instantly. Process items below when you have a minute.
        </p>
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search inbox..."
          className="pl-9"
          aria-label="Search inbox"
        />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={showArchived ? 'No archived items' : 'Inbox zero'}
          description={
            showArchived
              ? 'Archived captures will appear here.'
              : 'Your inbox is clear. Capture the next idea above.'
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-card sm:p-5"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-sm font-medium leading-relaxed text-foreground">{item.content}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    {item.priority ? <PriorityBadge priority={item.priority} /> : null}
                    {item.category ? <Badge variant="outline">{item.category}</Badge> : null}
                    {item.projectId ? (
                      <Badge variant="secondary">{getProjectName(projects, item.projectId)}</Badge>
                    ) : null}
                  </div>
                </div>

                {!item.archived ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:w-[22rem]">
                    <Select
                      value={item.priority ?? ''}
                      onChange={(event) =>
                        updateInboxItem(item.id, {
                          priority: (event.target.value || null) as Priority | null,
                        })
                      }
                      aria-label="Assign priority"
                    >
                      <option value="">Priority</option>
                      {PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={item.category ?? ''}
                      onChange={(event) =>
                        updateInboxItem(item.id, {
                          category: (event.target.value || null) as TaskCategory | null,
                        })
                      }
                      aria-label="Assign category"
                    >
                      <option value="">Category</option>
                      {TASK_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </Select>
                    <Select
                      value={item.projectId ?? ''}
                      onChange={(event) =>
                        updateInboxItem(item.id, {
                          projectId: event.target.value || null,
                        })
                      }
                      aria-label="Move to project"
                      className="sm:col-span-2"
                    >
                      <option value="">Move to project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </Select>
                    <Button
                      onClick={() => {
                        convertInboxToTask(item.id)
                        toast.success('Converted to task')
                      }}
                    >
                      Convert to task
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          archiveInboxItem(item.id)
                          toast.message('Archived')
                        }}
                      >
                        <Archive /> Archive
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        aria-label="Delete inbox item"
                        onClick={() => setDeletingItem(item)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeletingItem(item)}
                  >
                    <Trash2 /> Delete
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmationDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title="Delete inbox item?"
        description="This permanently removes the capture from your inbox."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deletingItem) return
          deleteInboxItem(deletingItem.id)
          toast.success('Deleted')
          setDeletingItem(null)
        }}
      />
    </div>
  )
}
