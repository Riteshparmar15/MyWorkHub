import { motion } from 'framer-motion'
import { Calendar, Mail, MoreHorizontal, Phone, Trash2 } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { clientStatusLabel, formatShortDate, todayISO } from '@/lib/workspace-utils'
import type { Client } from '@/types'

type ClientCardProps = {
  client: Client
  openTaskCount?: number
  onEdit: (client: Client) => void
  onDelete: (client: Client) => void
  onOpen: (client: Client) => void
}

export function getLastContactDate(client: Client): string | null {
  if (!client.contactHistory.length) return null
  const sorted = [...client.contactHistory].sort((a, b) => b.date.localeCompare(a.date))
  return sorted[0]?.date ?? null
}

export function ClientCard({
  client,
  openTaskCount = 0,
  onEdit,
  onDelete,
  onOpen,
}: ClientCardProps) {
  const lastContact = getLastContactDate(client)
  const today = todayISO()
  const followUpDue =
    Boolean(client.followUpDate) &&
    (client.followUpDate as string) <= today &&
    client.status !== 'completed' &&
    client.status !== 'lost'

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col justify-between rounded-lg border border-border bg-card p-5 shadow-card transition-ui hover:border-brand-blue/30"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <button type="button" onClick={() => onOpen(client)} className="min-w-0 text-left">
            <p className="truncate text-[15px] font-semibold text-foreground hover:text-brand-blue">
              {client.businessName}
            </p>
            <p className="mt-0.5 truncate text-meta">{client.name}</p>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${client.businessName}`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onOpen(client)}>Open profile</DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(client)}>Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => onDelete(client)}
              >
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <StatusBadge
            label={clientStatusLabel(client.status)}
            tone={
              client.status === 'active_client' || client.status === 'completed'
                ? 'success'
                : client.status === 'lost'
                  ? 'danger'
                  : 'mint'
            }
          />
          <StatusBadge label={client.leadSource} tone="info" />
          {openTaskCount > 0 ? (
            <StatusBadge label={`${openTaskCount} tasks`} tone="default" />
          ) : null}
        </div>

        <div className="mt-3.5 space-y-1.5 text-meta">
          <p className="flex items-center gap-1.5 truncate">
            <Mail className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{client.email || 'No email'}</span>
          </p>
          <p className="flex items-center gap-1.5 truncate">
            <Phone className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{client.phone || 'No phone'}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-text-secondary">
        <span>Last: {lastContact ? formatShortDate(lastContact) : 'None'}</span>
        <span
          className={cn(
            'inline-flex items-center gap-1',
            followUpDue && 'font-medium text-warning',
          )}
        >
          <Calendar className="h-3 w-3" />
          Next: {formatShortDate(client.followUpDate)}
        </span>
      </div>
    </motion.article>
  )
}
