import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { PriorityBadge } from '@/components/common/PriorityBadge'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { formatRelativeTime } from '@/lib/dashboard-utils'
import { cn } from '@/lib/utils'
import {
  CLIENT_STATUSES,
  clientStatusLabel,
  createId,
  formatDisplayDate,
  formatShortDate,
  getProjectName,
  statusLabel,
  todayISO,
} from '@/lib/workspace-utils'
import type { Client, ClientStatus, Project, Task } from '@/types'

type ProfileTab = 'overview' | 'tasks' | 'projects' | 'followups' | 'notes' | 'activity'

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'projects', label: 'Projects' },
  { id: 'followups', label: 'Follow-ups' },
  { id: 'notes', label: 'Notes' },
  { id: 'activity', label: 'Activity' },
]

type ClientDetailSheetProps = {
  client: Client | null
  projects: Project[]
  tasks?: Task[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdateClient: (id: string, patch: Partial<Client>) => void
  onEdit: (client: Client) => void
  onDelete: (client: Client) => void
  onAddTask?: (client: Client) => void
  onToggleTaskComplete?: (taskId: string) => void
  onOpenTask?: (task: Task) => void
}

export function ClientDetailSheet({
  client,
  projects,
  tasks = [],
  open,
  onOpenChange,
  onUpdateClient,
  onEdit,
  onDelete,
  onAddTask,
  onToggleTaskComplete,
  onOpenTask,
}: ClientDetailSheetProps) {
  const [tab, setTab] = useState<ProfileTab>('overview')
  const [logSummary, setLogSummary] = useState('')
  const [logDate, setLogDate] = useState(todayISO())
  const [nextFollowUp, setNextFollowUp] = useState('')

  if (!client) return null

  const linkedProjects = projects.filter((p) => client.projectIds.includes(p.id))
  const clientTasks = tasks.filter(
    (task) => task.clientId === client.id && task.status !== 'archived',
  )
  const sortedHistory = [...client.contactHistory].sort((a, b) => b.date.localeCompare(a.date))
  const lastContact = sortedHistory[0]?.date ?? null

  const handleRecordFollowUp = (event: React.FormEvent) => {
    event.preventDefault()
    if (!logSummary.trim()) {
      toast.error('Please enter a follow-up summary')
      return
    }
    const entry = {
      id: createId('contact'),
      date: logDate || todayISO(),
      summary: logSummary.trim(),
    }
    const patch: Partial<Client> = {
      contactHistory: [entry, ...client.contactHistory],
    }
    if (nextFollowUp) {
      patch.followUpDate = nextFollowUp
    }
    onUpdateClient(client.id, patch)
    setLogSummary('')
    setNextFollowUp('')
    toast.success('Follow-up recorded')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-lg p-0 sm:max-w-lg">
        <div className="flex h-full flex-col">
          <SheetHeader className="border-b border-border p-5 pr-12">
            <SheetTitle className="text-left text-base font-semibold">
              {client.businessName}
            </SheetTitle>
            <p className="text-meta">{client.name}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge label={clientStatusLabel(client.status)} tone="mint" />
              <StatusBadge label={client.leadSource} tone="info" />
            </div>
          </SheetHeader>

          <div
            role="tablist"
            aria-label="Client profile sections"
            className="flex gap-1 overflow-x-auto border-b border-border px-4 py-2"
          >
            {TABS.map((item) => (
              <Button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                variant={tab === item.id ? 'soft' : 'ghost'}
                size="sm"
                onClick={() => setTab(item.id)}
              >
                {item.label}
                {item.id === 'tasks' && clientTasks.length > 0 ? (
                  <Badge variant="outline" className="ml-1">
                    {clientTasks.length}
                  </Badge>
                ) : null}
              </Button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {tab === 'overview' ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="client-detail-status" className="text-label">
                    Pipeline status
                  </label>
                  <Select
                    id="client-detail-status"
                    value={client.status}
                    onChange={(event) => {
                      onUpdateClient(client.id, { status: event.target.value as ClientStatus })
                      toast.success('Client status updated')
                    }}
                  >
                    {CLIENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {clientStatusLabel(status)}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2.5 rounded-lg border border-border bg-surface-secondary/70 p-3.5 text-[13px]">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-brand-blue" />
                    <span className="text-text-secondary">Email</span>
                    <span className="ml-auto truncate font-medium text-foreground">
                      {client.email || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-brand-blue" />
                    <span className="text-text-secondary">Phone</span>
                    <span className="ml-auto font-medium text-foreground">
                      {client.phone || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-brand-blue" />
                    <span className="text-text-secondary">Last contact</span>
                    <span className="ml-auto font-medium text-foreground">
                      {lastContact ? formatDisplayDate(lastContact) : 'None'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-brand-blue" />
                    <span className="text-text-secondary">Next follow-up</span>
                    <span className="ml-auto font-medium text-foreground">
                      {formatDisplayDate(client.followUpDate)}
                    </span>
                  </div>
                  {client.website ? (
                    <div className="flex items-center gap-2 border-t border-border pt-2.5">
                      <ExternalLink className="h-4 w-4 text-brand-blue" />
                      <a
                        href={client.website}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-brand-blue hover:underline"
                      >
                        {client.website}
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {tab === 'tasks' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-label">Client tasks ({clientTasks.length})</p>
                  {onAddTask ? (
                    <Button type="button" size="sm" variant="mint" onClick={() => onAddTask(client)}>
                      <Plus className="h-3.5 w-3.5" /> Add task
                    </Button>
                  ) : null}
                </div>
                {clientTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-4 text-center text-meta">
                    No tasks assigned to this client yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                    {clientTasks.map((task) => {
                      const completed = task.status === 'completed'
                      return (
                        <li key={task.id} className="flex items-center gap-3 px-3.5 py-2.5">
                          {onToggleTaskComplete ? (
                            <button
                              type="button"
                              onClick={() => onToggleTaskComplete(task.id)}
                              className="shrink-0 text-muted-foreground transition-ui hover:text-brand-teal"
                              aria-label={
                                completed ? `Reopen "${task.title}"` : `Complete "${task.title}"`
                              }
                            >
                              {completed ? (
                                <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                              ) : (
                                <Circle className="h-4 w-4" />
                              )}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => onOpenTask?.(task)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p
                              className={cn(
                                'truncate text-[13px] font-medium text-foreground hover:text-brand-blue',
                                completed && 'line-through opacity-70',
                              )}
                            >
                              {task.title}
                            </p>
                            <p className="truncate text-meta">
                              {getProjectName(projects, task.projectId)} · {statusLabel(task.status)} · Due{' '}
                              {formatShortDate(task.dueDate)}
                            </p>
                          </button>
                          <PriorityBadge priority={task.priority} />
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            ) : null}

            {tab === 'projects' ? (
              linkedProjects.length === 0 ? (
                <p className="text-meta">
                  No projects linked yet. Use Edit to associate a project with this client.
                </p>
              ) : (
                <ul className="space-y-2">
                  {linkedProjects.map((project) => (
                    <li key={project.id}>
                      <Link
                        to={`/projects/${project.id}`}
                        className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-secondary/60 p-3 transition-ui hover:bg-hover"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {project.name}
                          </p>
                          <p className="text-meta">
                            {project.category} · Due {formatDisplayDate(project.deadline)}
                          </p>
                        </div>
                        <Briefcase className="h-4 w-4 shrink-0 text-brand-blue" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            {tab === 'followups' ? (
              <div className="space-y-4">
                <form
                  onSubmit={handleRecordFollowUp}
                  className="space-y-3 rounded-lg border border-border bg-surface-secondary/60 p-3.5"
                >
                  <p className="text-card-title text-foreground">Record follow-up</p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="followup-log-date" className="text-label">
                        Contact date
                      </label>
                      <Input
                        id="followup-log-date"
                        type="date"
                        value={logDate}
                        onChange={(event) => setLogDate(event.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="followup-next-date" className="text-label">
                        Next follow-up (optional)
                      </label>
                      <Input
                        id="followup-next-date"
                        type="date"
                        value={nextFollowUp}
                        onChange={(event) => setNextFollowUp(event.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="followup-summary" className="text-label">
                      Summary
                    </label>
                    <Textarea
                      id="followup-summary"
                      value={logSummary}
                      onChange={(event) => setLogSummary(event.target.value)}
                      placeholder="Call notes, proposal feedback, next steps..."
                      className="min-h-[72px]"
                    />
                  </div>
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" /> Save follow-up
                  </Button>
                </form>

                <div className="space-y-2">
                  <p className="text-label">Contact history</p>
                  {sortedHistory.length === 0 ? (
                    <p className="text-meta">No contact history recorded yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {sortedHistory.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-md border border-border bg-card p-3 text-[13px]"
                        >
                          <p className="text-meta">{formatDisplayDate(item.date)}</p>
                          <p className="mt-1 text-foreground">{item.summary}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}

            {tab === 'notes' ? (
              <div className="space-y-3">
                <p className="text-label">Client notes</p>
                <p className="whitespace-pre-wrap rounded-lg border border-border bg-surface-secondary/60 p-4 text-body text-foreground">
                  {client.notes || 'No notes added yet. Click Edit to add notes.'}
                </p>
              </div>
            ) : null}

            {tab === 'activity' ? (
              <div className="space-y-2">
                <p className="text-label">Timeline</p>
                <ul className="divide-y divide-border">
                  <li className="py-2.5 text-[13px]">
                    <p className="font-medium text-foreground">Client record updated</p>
                    <p className="text-meta">{formatRelativeTime(client.updatedAt)}</p>
                  </li>
                  {sortedHistory.map((item) => (
                    <li key={item.id} className="py-2.5 text-[13px]">
                      <p className="font-medium text-foreground">{item.summary}</p>
                      <p className="text-meta">{formatDisplayDate(item.date)}</p>
                    </li>
                  ))}
                  <li className="py-2.5 text-[13px]">
                    <p className="font-medium text-foreground">Client added to workspace</p>
                    <p className="text-meta">{formatDisplayDate(client.createdAt)}</p>
                  </li>
                </ul>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border p-4">
            <Button variant="outline" className="flex-1" onClick={() => onEdit(client)}>
              Edit client
            </Button>
            <Button
              variant="destructive"
              size="icon"
              aria-label="Delete client"
              onClick={() => onDelete(client)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
