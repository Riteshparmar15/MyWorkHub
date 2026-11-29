import { Briefcase, Kanban, LayoutGrid, List, Plus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ClientCard, getLastContactDate } from '@/components/clients/ClientCard'
import { ClientDetailSheet } from '@/components/clients/ClientDetailSheet'
import { ClientFormDialog } from '@/components/clients/ClientFormDialog'
import { ClientPipelineView } from '@/components/clients/ClientPipelineView'
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { useCreateQueryFlag } from '@/hooks/useCreateQueryFlag'
import {
  CLIENT_STATUSES,
  clientStatusLabel,
  formatShortDate,
  todayISO,
} from '@/lib/workspace-utils'
import { useWorkspace } from '@/providers/WorkspaceProvider'
import type { Client, ClientStatus } from '@/types'

type ViewMode = 'cards' | 'table' | 'pipeline'

export function BusinessClientsPage() {
  const { clients, projects, addClient, updateClient, deleteClient } = useWorkspace()
  const [view, setView] = useState<ViewMode>('cards')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ClientStatus | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [deleting, setDeleting] = useState<Client | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedId) ?? null,
    [clients, selectedId],
  )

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
        client.email.toLowerCase().includes(query) ||
        client.phone.toLowerCase().includes(query)
      )
    })
  }, [clients, search, statusFilter])

  const today = todayISO()
  const total = clients.length
  const active = clients.filter((client) => client.status === 'active_client').length
  const leads = clients.filter((client) =>
    ['new_lead', 'contacted', 'interested', 'proposal_sent'].includes(client.status),
  ).length
  const followUpsDue = clients.filter(
    (client) =>
      client.followUpDate &&
      client.followUpDate <= today &&
      client.status !== 'completed' &&
      client.status !== 'lost',
  ).length

  const openProfile = (client: Client) => {
    setSelectedId(client.id)
    setDetailOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
      <PageHeader
        title="Business & Clients"
        description="Manage leads, active clients, follow-ups, and linked projects."
        badge={`${filtered.length} shown`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-border bg-card p-0.5">
              <Button
                type="button"
                size="sm"
                variant={view === 'cards' ? 'soft' : 'ghost'}
                onClick={() => setView('cards')}
              >
                <LayoutGrid className="h-4 w-4" /> Cards
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === 'table' ? 'soft' : 'ghost'}
                onClick={() => setView('table')}
              >
                <List className="h-4 w-4" /> Table
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === 'pipeline' ? 'soft' : 'ghost'}
                onClick={() => setView('pipeline')}
              >
                <Kanban className="h-4 w-4" /> Pipeline
              </Button>
            </div>
            <Button type="button" variant="mint" size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" /> New client
            </Button>
          </div>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total clients', value: total },
          { label: 'Active clients', value: active },
          { label: 'Potential leads', value: leads },
          { label: 'Follow-ups due', value: followUpsDue },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-card p-4 shadow-card">
            <p className="text-meta">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search clients...">
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as ClientStatus | 'all')}
          className="h-9 w-auto min-w-[150px]"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {CLIENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {clientStatusLabel(status)}
            </option>
          ))}
        </Select>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No clients found"
          description="Add a lead or client to start tracking your pipeline."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add client
            </Button>
          }
        />
      ) : view === 'cards' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              onOpen={openProfile}
              onEdit={(item) => {
                setEditing(item)
                setFormOpen(true)
              }}
              onDelete={setDeleting}
            />
          ))}
        </div>
      ) : view === 'table' ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-card">
          <table className="min-w-full text-left text-[13px]">
            <thead className="border-b border-border bg-surface-secondary text-label">
              <tr>
                <th className="px-4 py-3 font-medium">Business &amp; Contact</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Email &amp; Phone</th>
                <th className="px-4 py-3 font-medium">Last contact</th>
                <th className="px-4 py-3 font-medium">Next follow-up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((client) => {
                const lastContact = getLastContactDate(client)
                return (
                  <tr
                    key={client.id}
                    className="cursor-pointer transition-ui hover:bg-hover/40"
                    onClick={() => openProfile(client)}
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{client.businessName}</p>
                      <p className="text-meta">{client.name}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={clientStatusLabel(client.status)} tone="mint" />
                    </td>
                    <td className="px-4 py-3 text-meta">
                      <p>{client.email || '—'}</p>
                      <p>{client.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-meta">
                      {lastContact ? formatShortDate(lastContact) : '—'}
                    </td>
                    <td className="px-4 py-3 text-meta">
                      {formatShortDate(client.followUpDate)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <ClientPipelineView
          clients={filtered}
          onOpen={openProfile}
          onMoveStatus={(clientId, status) => {
            updateClient(clientId, { status })
            toast.message('Pipeline updated', {
              description: `Moved to ${clientStatusLabel(status)}`,
            })
          }}
        />
      )}

      <ClientDetailSheet
        client={selectedClient}
        projects={projects}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onUpdateClient={updateClient}
        onEdit={(item) => {
          setEditing(item)
          setDetailOpen(false)
          setFormOpen(true)
        }}
        onDelete={setDeleting}
      />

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
          setDetailOpen(false)
          toast.success('Client deleted')
          setDeleting(null)
        }}
      />
    </div>
  )
}
