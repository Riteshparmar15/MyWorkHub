import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CLIENT_STATUSES, clientStatusLabel } from '@/lib/workspace-utils'
import type { Client, ClientDraft, Project } from '@/types'

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  businessName: z.string().min(2, 'Business name is required'),
  email: z.string(),
  phone: z.string(),
  website: z.string(),
  status: z.enum([
    'new_lead',
    'contacted',
    'interested',
    'proposal_sent',
    'active_client',
    'completed',
    'lost',
  ]),
  leadSource: z.string().min(1, 'Lead source is required'),
  followUpDate: z.string(),
  notes: z.string(),
  projectId: z.string(),
})

type FormValues = z.infer<typeof schema>

type ClientFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Project[]
  initialClient?: Client | null
  onSubmit: (draft: ClientDraft) => void
}

export function ClientFormDialog({
  open,
  onOpenChange,
  projects,
  initialClient,
  onSubmit,
}: ClientFormDialogProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      businessName: '',
      email: '',
      phone: '',
      website: '',
      status: 'new_lead',
      leadSource: 'Referral',
      followUpDate: '',
      notes: '',
      projectId: '',
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      name: initialClient?.name ?? '',
      businessName: initialClient?.businessName ?? '',
      email: initialClient?.email ?? '',
      phone: initialClient?.phone ?? '',
      website: initialClient?.website ?? '',
      status: initialClient?.status ?? 'new_lead',
      leadSource: initialClient?.leadSource ?? 'Referral',
      followUpDate: initialClient?.followUpDate ?? '',
      notes: initialClient?.notes ?? '',
      projectId: initialClient?.projectIds[0] ?? '',
    })
  }, [open, initialClient, form])

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit({
      name: values.name,
      businessName: values.businessName,
      email: values.email,
      phone: values.phone,
      website: values.website,
      status: values.status,
      leadSource: values.leadSource,
      followUpDate: values.followUpDate || null,
      notes: values.notes,
      projectIds: values.projectId ? [values.projectId] : [],
      contactHistory: initialClient?.contactHistory ?? [],
    })
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initialClient ? 'Edit client' : 'Add client'}</DialogTitle>
          <DialogDescription>Track leads and clients through your freelance pipeline.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-name">Contact name</Label>
              <Input id="client-name" {...form.register('name')} />
              {form.formState.errors.name ? (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-business">Business</Label>
              <Input id="client-business" {...form.register('businessName')} />
              {form.formState.errors.businessName ? (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.businessName.message}
                </p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-email">Email</Label>
              <Input id="client-email" type="email" {...form.register('email')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-phone">Phone</Label>
              <Input id="client-phone" {...form.register('phone')} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="client-website">Website</Label>
            <Input id="client-website" {...form.register('website')} placeholder="https://" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-status">Status</Label>
              <Select id="client-status" {...form.register('status')}>
                {CLIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {clientStatusLabel(status)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-source">Lead source</Label>
              <Input id="client-source" {...form.register('leadSource')} />
              {form.formState.errors.leadSource ? (
                <p className="text-xs text-danger" role="alert">
                  {form.formState.errors.leadSource.message}
                </p>
              ) : null}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-followup">Follow-up date</Label>
              <Input id="client-followup" type="date" {...form.register('followUpDate')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-project">Associated project</Label>
              <Select id="client-project" {...form.register('projectId')}>
                <option value="">None</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="client-notes">Notes</Label>
            <Textarea id="client-notes" {...form.register('notes')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{initialClient ? 'Save' : 'Add client'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
