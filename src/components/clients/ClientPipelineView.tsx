import { Calendar } from 'lucide-react'
import { getLastContactDate } from '@/components/clients/ClientCard'
import { Badge } from '@/components/ui/badge'
import { Select } from '@/components/ui/select'
import { CLIENT_STATUSES, clientStatusLabel, formatShortDate } from '@/lib/workspace-utils'
import type { Client, ClientStatus } from '@/types'

type ClientPipelineViewProps = {
  clients: Client[]
  onOpen: (client: Client) => void
  onMoveStatus: (clientId: string, status: ClientStatus) => void
}

export function ClientPipelineView({
  clients,
  onOpen,
  onMoveStatus,
}: ClientPipelineViewProps) {
  return (
    <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
      {CLIENT_STATUSES.map((status) => {
        const columnClients = clients.filter((client) => client.status === status)
        const stageLabel =
          status === 'active_client' ? 'Active / Won' : clientStatusLabel(status)

        return (
          <section
            key={status}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const clientId = event.dataTransfer.getData('text/client-id')
              if (clientId) onMoveStatus(clientId, status)
            }}
            className="flex min-h-[16rem] min-w-[210px] flex-col rounded-lg border border-border bg-surface-secondary/70 p-3"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="truncate text-card-title text-foreground">{stageLabel}</h3>
              <Badge variant="outline">{columnClients.length}</Badge>
            </div>

            <div className="flex-1 space-y-2">
              {columnClients.length === 0 ? (
                <p className="rounded-md border border-dashed border-border px-2.5 py-6 text-center text-[11px] text-text-muted">
                  Drop lead here
                </p>
              ) : (
                columnClients.map((client) => {
                  const lastContact = getLastContactDate(client)
                  return (
                    <div
                      key={client.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData('text/client-id', client.id)
                        event.dataTransfer.effectAllowed = 'move'
                      }}
                      className="cursor-grab rounded-md border border-border bg-card p-3 shadow-card transition-ui hover:border-brand-blue/40 active:cursor-grabbing"
                    >
                      <button
                        type="button"
                        onClick={() => onOpen(client)}
                        className="w-full text-left"
                      >
                        <p className="truncate text-[13px] font-medium text-foreground hover:text-brand-blue">
                          {client.businessName}
                        </p>
                        <p className="mt-0.5 truncate text-meta">{client.name}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-text-secondary">
                          <span>{lastContact ? `Last ${formatShortDate(lastContact)}` : 'No log'}</span>
                          {client.followUpDate ? (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatShortDate(client.followUpDate)}
                            </span>
                          ) : null}
                        </div>
                      </button>
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2 lg:hidden">
                        <span className="text-[11px] text-muted-foreground">Stage</span>
                        <Select
                          value={client.status}
                          onChange={(event) =>
                            onMoveStatus(client.id, event.target.value as ClientStatus)
                          }
                          aria-label={`Move ${client.businessName} stage`}
                          className="h-8 w-auto min-w-[130px] text-xs"
                        >
                          {CLIENT_STATUSES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage === 'active_client' ? 'Active / Won' : clientStatusLabel(stage)}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
