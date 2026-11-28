import { motion } from 'framer-motion'
import { Mail, MoreHorizontal, Phone } from 'lucide-react'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { clientStatusLabel, formatShortDate } from '@/lib/workspace-utils'
import type { Client } from '@/types'

type ClientCardProps = {
  client: Client
  onEdit: (client: Client) => void
  onDelete: (client: Client) => void
  onOpen: (client: Client) => void
}

export function ClientCard({ client, onEdit, onDelete, onOpen }: ClientCardProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="rounded-lg border border-border bg-card p-5 shadow-card transition-colors hover:border-brand-blue/30"
    >
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => onOpen(client)} className="min-w-0 text-left">
          <p className="text-[15px] font-medium text-foreground">{client.businessName}</p>
          <p className="mt-1 text-sm text-muted-foreground">{client.name}</p>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Client actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onOpen(client)}>Open</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(client)}>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => onDelete(client)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge label={clientStatusLabel(client.status)} tone="mint" />
        <StatusBadge label={client.leadSource} tone="info" />
      </div>

      <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        <p className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" /> {client.email || 'No email'}
        </p>
        <p className="inline-flex items-center gap-1.5">
          <Phone className="h-3.5 w-3.5" /> {client.phone || 'No phone'}
        </p>
        <p>Follow-up: {formatShortDate(client.followUpDate)}</p>
      </div>
    </motion.article>
  )
}
