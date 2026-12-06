import {
  Archive,
  ArchiveRestore,
  CheckSquare,
  Inbox,
  NotebookPen,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  PRIORITIES,
  TASK_CATEGORIES,
  formatShortDate,
  getProjectName,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { InboxItem, InboxItemType, Priority, TaskCategory } from '@/types'

const INBOX_TYPE_LABELS: Record<InboxItemType, string> = {
  task: 'Task',
  idea: 'Idea',
  note: 'Note',
  reminder: 'Reminder',
  thought: 'General thought',
}

const INBOX_TYPES: InboxItemType[] = ['task', 'idea', 'note', 'reminder', 'thought']

export function InboxPage() {
  const {
    inbox,
    projects,
    captureInbox,
    updateInboxItem,
    convertInboxToTask,
    convertInboxToNote,
    archiveInboxItem,
    unarchiveInboxItem,
    deleteInboxItem,
    bulkArchiveInbox,
    bulkDeleteInbox,
  } = useWorkspace()

  const captureInputRef = useRef<HTMLInputElement>(null)
  const [capture, setCapture] = useState('')
  const [captureType, setCaptureType] = useState<InboxItemType>('thought')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<InboxItemType | 'all'>('all')
  const [showArchived, setShowArchived] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deletingItem, setDeletingItem] = useState<InboxItem | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const activeCount = useMemo(() => inbox.filter((item) => !item.archived).length, [inbox])
  const archivedCount = useMemo(() => inbox.filter((item) => item.archived).length, [inbox])

  const items = useMemo(() => {
    const query = search.trim().toLowerCase()
    return inbox
      .filter((item) => (showArchived ? item.archived : !item.archived))
      .filter((item) => {
        if (typeFilter === 'all') return true
        return (item.itemType ?? 'thought') === typeFilter
      })
      .filter((item) => (query ? item.content.toLowerCase().includes(query) : true))
  }, [inbox, search, typeFilter, showArchived])

  const visibleIds = useMemo(() => items.map((item) => item.id), [items])
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))

  const handleCapture = () => {
    const value = capture.trim()
    if (!value) return
    captureInbox(value, captureType)
    setCapture('')
    toast.success(`Captured ${INBOX_TYPE_LABELS[captureType].toLowerCase()} to inbox`)
    captureInputRef.current?.focus()
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    }
  }

  const handleBulkConvertToTasks = () => {
    const targets = items.filter((item) => selectedIds.includes(item.id) && !item.archived)
    if (targets.length === 0) return
    let converted = 0
    for (const item of targets) {
      if (convertInboxToTask(item.id)) converted += 1
    }
    setSelectedIds([])
    toast.success(`Converted ${converted} ${converted === 1 ? 'item' : 'items'} to tasks`)
  }

  const handleBulkArchive = () => {
    const targets = selectedIds.filter((id) => visibleIds.includes(id))
    if (targets.length === 0) return
    bulkArchiveInbox(targets)
    setSelectedIds([])
    toast.message(`Archived ${targets.length} ${targets.length === 1 ? 'item' : 'items'}`)
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Inbox"
        description="Capture ideas, tasks, reminders, and notes fast, then triage them cleanly."
        badge={`${activeCount} open`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={!showArchived ? 'soft' : 'outline'}
              size="sm"
              onClick={() => {
                setShowArchived(false)
                setSelectedIds([])
              }}
            >
              Active ({activeCount})
            </Button>
            <Button
              type="button"
              variant={showArchived ? 'soft' : 'outline'}
              size="sm"
              onClick={() => {
                setShowArchived(true)
                setSelectedIds([])
              }}
            >
              <Archive className="h-4 w-4" />
              Archived ({archivedCount})
            </Button>
          </div>
        }
      />

      {/* Quick capture */}
      <section className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="inbox-capture" className="text-section-title text-foreground">
            Quick capture
          </label>
          <span className="text-meta">Press Enter to capture immediately</span>
        </div>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Select
            value={captureType}
            onChange={(event) => setCaptureType(event.target.value as InboxItemType)}
            aria-label="Capture item type"
            className="sm:w-44"
          >
            {INBOX_TYPES.map((type) => (
              <option key={type} value={type}>
                {INBOX_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
          <Input
            ref={captureInputRef}
            id="inbox-capture"
            value={capture}
            onChange={(event) => setCapture(event.target.value)}
            placeholder="Capture a task, idea, note, reminder, or thought..."
            className="flex-1"
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleCapture()
              }
            }}
          />
          <Button type="button" variant="mint" onClick={handleCapture} className="shrink-0">
            <Plus className="h-4 w-4" /> Capture
          </Button>
        </div>
      </section>

      {/* Search & type filters */}
      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search inbox...">
        <Select
          value={typeFilter}
          onChange={(event) => setTypeFilter(event.target.value as InboxItemType | 'all')}
          className="h-9 w-full sm:w-auto sm:min-w-[150px]"
          aria-label="Filter by item type"
        >
          <option value="all">All item types</option>
          {INBOX_TYPES.map((type) => (
            <option key={type} value={type}>
              {INBOX_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{items.length} shown</Badge>
      </FilterBar>

      {/* Bulk action bar */}
      {items.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2.5 shadow-card">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-foreground">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-border accent-[var(--brand-teal)]"
            />
            <span>
              {selectedIds.length > 0
                ? `${selectedIds.length} selected`
                : 'Select all shown'}
            </span>
          </label>

          {selectedIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {!showArchived ? (
                <>
                  <Button type="button" size="sm" variant="soft" onClick={handleBulkConvertToTasks}>
                    <CheckSquare className="h-3.5 w-3.5" /> Convert to tasks
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={handleBulkArchive}>
                    <Archive className="h-3.5 w-3.5" /> Archive
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setBulkDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Inbox list */}
      {items.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={showArchived ? 'No archived items' : 'Inbox zero'}
          description={
            showArchived
              ? 'Archived captures will appear here.'
              : 'Your inbox is clear. Capture the next idea, task, or reminder above.'
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const itemType = item.itemType ?? 'thought'
            const checked = selectedIds.includes(item.id)
            return (
              <li
                key={item.id}
                className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`Select "${item.content}"`}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-border accent-[var(--brand-teal)]"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-sm font-medium leading-relaxed text-foreground">
                        {item.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-meta">
                        <Badge variant="secondary">{INBOX_TYPE_LABELS[itemType]}</Badge>
                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                        {item.priority ? <PriorityBadge priority={item.priority} /> : null}
                        {item.category ? <Badge variant="outline">{item.category}</Badge> : null}
                        {item.projectId ? (
                          <Badge variant="outline">{getProjectName(projects, item.projectId)}</Badge>
                        ) : null}
                        {item.dueDate ? (
                          <Badge variant="info">Due {formatShortDate(item.dueDate)}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {!item.archived ? (
                    <div className="grid gap-2 sm:grid-cols-2 lg:w-[25rem]">
                      <Select
                        value={itemType}
                        onChange={(event) =>
                          updateInboxItem(item.id, {
                            itemType: event.target.value as InboxItemType,
                          })
                        }
                        aria-label="Item type"
                        className="h-9 text-xs"
                      >
                        {INBOX_TYPES.map((type) => (
                          <option key={type} value={type}>
                            Type: {INBOX_TYPE_LABELS[type]}
                          </option>
                        ))}
                      </Select>
                      <Select
                        value={item.priority ?? ''}
                        onChange={(event) =>
                          updateInboxItem(item.id, {
                            priority: (event.target.value || null) as Priority | null,
                          })
                        }
                        aria-label="Assign priority"
                        className="h-9 text-xs"
                      >
                        <option value="">Priority</option>
                        {PRIORITIES.map((priority) => (
                          <option key={priority} value={priority}>
                            {priority.charAt(0).toUpperCase() + priority.slice(1)}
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
                        className="h-9 text-xs"
                      >
                        <option value="">Category</option>
                        {TASK_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </Select>
                      <Input
                        type="date"
                        value={item.dueDate ?? ''}
                        onChange={(event) =>
                          updateInboxItem(item.id, {
                            dueDate: event.target.value || null,
                          })
                        }
                        aria-label="Assign due date"
                        className="h-9 text-xs"
                      />
                      <Select
                        value={item.projectId ?? ''}
                        onChange={(event) =>
                          updateInboxItem(item.id, {
                            projectId: event.target.value || null,
                          })
                        }
                        aria-label="Assign to project"
                        className="h-9 text-xs sm:col-span-2"
                      >
                        <option value="">Assign to project</option>
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          convertInboxToTask(item.id)
                          toast.success('Converted to task')
                        }}
                      >
                        <CheckSquare className="h-3.5 w-3.5" /> Convert to task
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="soft"
                        onClick={() => {
                          convertInboxToNote(item.id)
                          toast.success('Converted to note')
                        }}
                      >
                        <NotebookPen className="h-3.5 w-3.5" /> Convert to note
                      </Button>
                      <div className="flex gap-2 sm:col-span-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => {
                            archiveInboxItem(item.id)
                            toast.message('Archived')
                          }}
                        >
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-sm"
                          aria-label="Delete inbox item"
                          onClick={() => setDeletingItem(item)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          unarchiveInboxItem(item.id)
                          toast.success('Restored to active inbox')
                        }}
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeletingItem(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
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
          setSelectedIds((prev) => prev.filter((id) => id !== deletingItem.id))
          toast.success('Deleted')
          setDeletingItem(null)
        }}
      />

      <ConfirmationDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Delete ${selectedIds.length} selected items?`}
        description="This permanently removes all selected captures from your inbox."
        confirmLabel="Delete selected"
        destructive
        onConfirm={() => {
          bulkDeleteInbox(selectedIds)
          toast.success(`Deleted ${selectedIds.length} items`)
          setSelectedIds([])
        }}
      />
    </div>
  )
}
