import { Briefcase, LayoutGrid, List, Plus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ClientCard } from '@/components/clients/ClientCard'
import { ClientFormDialog } from '@/components/clients/ClientFormDialog'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LIFE_DEMO_LABEL } from '@/data/life'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import {
  CLIENT_STATUSES,
  clientStatusLabel,
  formatDisplayDate,
  formatShortDate,
  getProjectName,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Client, ClientStatus } from '@/types'

type ViewMode = 'cards' | 'table'

export function BusinessClientsPage() {
  const { clients, projects, addClient, updateClient, deleteClient } = useWorkspace()
  const [view, setView] = useState<ViewMode>('cards')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClientStatus | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [deleting, setDeleting] = useState<Client | null>(null)
  const [selected, setSelected] = useState<Client | null>(null)

  const openCreate = useCallback(() => {
    setEditing(null)
    setFormOpen(true)
  }, [])

  useCreateQueryFlag(openCreate)

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return clients.filter((client) => {
      if (statusFilter !== 'all' && client.status !== statusFilter) return false
      if (!query) return true
      return (
        client.name.toLowerCase().includes(query) ||
        client.businessName.toLowerCase().includes(query) ||
        client.email.toLowerCase().includes(query)
      )
    })
  }, [clients, search, statusFilter])

  const total = clients.length
  const active = clients.filter((client) => client.status === 'active_client').length
  const leads = clients.filter((client) =>
    ['new_lead', 'contacted', 'interested', 'proposal_sent'].includes(client.status),
  ).length
  const followUpsDue = clients.filter(
    (client) => client.followUpDate && client.followUpDate <= todayISO(),
  ).length

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <PageHeader
        title="Business & Clients"
        description="Manage freelancing leads, clients, and follow-ups in one pipeline."
        badge={LIFE_DEMO_LABEL}
        actions={
          <>
            <div className="flex rounded-xl border border-border bg-card p-1">
              <Button
                size="sm"
                variant={view === 'cards' ? 'soft' : 'ghost'}
                onClick={() => setView('cards')}
              >
                <LayoutGrid /> Cards
              </Button>
              <Button
                size="sm"
                variant={view === 'table' ? 'soft' : 'ghost'}
                onClick={() => setView('table')}
              >
                <List /> Table
              </Button>
            </div>
            <Button onClick={openCreate}>
              <Plus /> New client
            </Button>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total clients', value: total },
          { label: 'Active clients', value: active },
          { label: 'Potential leads', value: leads },
          { label: 'Follow-ups due', value: followUpsDue },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-foreground">{stat.value}</p>
          </div>
        ))}
      </section>

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search clients...">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as ClientStatus | 'all')}
          className="w-auto min-w-40"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {CLIENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {clientStatusLabel(status)}
            </option>
          ))}
        </Select>
        <Badge variant="outline">{filtered.length} shown</Badge>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No clients found"
          description="Add a lead or client to start tracking your pipeline."
          action={
            <Button
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              <Plus /> Add client
            </Button>
          }
        />
      ) : view === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              onOpen={setSelected}
              onEdit={(item) => {
                setEditing(item)
                setFormOpen(true)
              }}
              onDelete={setDeleting}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Follow-up</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((client) => (
                <tr
                  key={client.id}
                  className="cursor-pointer hover:bg-muted/30"
                  onClick={() => setSelected(client)}
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{client.businessName}</p>
                    <p className="text-xs text-muted-foreground">{client.name}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={clientStatusLabel(client.status)} tone="mint" />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{client.leadSource}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatShortDate(client.followUpDate)}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{client.email || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ClientFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        projects={projects}
        initialClient={editing}
        onSubmit={(draft) => {
          if (editing) {
            updateClient(editing.id, draft)
            toast.success('Client updated')
          } else {
            addClient(draft)
            toast.success('Client added')
          }
        }}
      />

      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete client?"
        description="This removes the client and contact history from your workspace."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleting) return
          deleteClient(deleting.id)
          toast.success('Client deleted')
          setDeleting(null)
        }}
      />

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.businessName}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={clientStatusLabel(selected.status)} tone="mint" />
                  <StatusBadge label={selected.leadSource} tone="info" />
                </div>
                <p className="text-muted-foreground">
                  {selected.name} · {selected.email || 'No email'} · {selected.phone || 'No phone'}
                </p>
                {selected.website ? (
                  <a
                    href={selected.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    {selected.website}
                  </a>
                ) : null}
                <p>
                  <span className="text-muted-foreground">Follow-up:</span>{' '}
                  {formatDisplayDate(selected.followUpDate)}
                </p>
                <p className="leading-relaxed text-foreground">{selected.notes || 'No notes yet.'}</p>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Associated projects
                  </p>
                  {selected.projectIds.length === 0 ? (
                    <p className="text-muted-foreground">None linked</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selected.projectIds.map((id) => (
                        <Badge key={id} variant="outline">
                          {getProjectName(projects, id)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Contact history
                  </p>
                  {selected.contactHistory.length === 0 ? (
                    <p className="text-muted-foreground">No history yet</p>
                  ) : (
                    <ul className="space-y-2">
                      {selected.contactHistory.map((item) => (
                        <li key={item.id} className="rounded-xl border border-border bg-muted/30 p-3">
                          <p className="text-xs text-muted-foreground">
                            {formatDisplayDate(item.date)}
                          </p>
                          <p className="mt-1 text-foreground">{item.summary}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditing(selected)
                      setSelected(null)
                      setFormOpen(true)
                    }}
                  >
                    Edit
                  </Button>
                  <Button variant="ghost" onClick={() => setSelected(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
