import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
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
import {
  PRIORITIES,
  TASK_CATEGORIES,
  TASK_STATUSES,
  getClientLabel,
  todayISO,
} from '@/lib/workspace-utils'
import type { Client, Project, Task, TaskDraft } from '@/types'

const taskSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  description: z.string(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  status: z.enum(['todo', 'in_progress', 'completed', 'archived']),
  category: z.enum(['Office', 'Freelance', 'Personal', 'Learning', 'Business']),
  projectId: z.string(),
  clientId: z.string(),
  dueDate: z.string(),
  startDate: z.string(),
  myDay: z.boolean(),
})

type TaskFormValues = z.infer<typeof taskSchema>

type TaskFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Project[]
  clients?: Client[]
  initialTask?: Task | null
  defaults?: Partial<TaskDraft>
  onSubmit: (draft: TaskDraft) => void
}

export function TaskFormDialog({
  open,
  onOpenChange,
  projects,
  clients = [],
  initialTask,
  defaults,
  onSubmit,
}: TaskFormDialogProps) {
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'medium',
      status: 'todo',
      category: 'Personal',
      projectId: '',
      clientId: '',
      dueDate: todayISO(),
      startDate: '',
      myDay: false,
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      title: initialTask?.title ?? defaults?.title ?? '',
      description: initialTask?.description ?? defaults?.description ?? '',
      priority: initialTask?.priority ?? defaults?.priority ?? 'medium',
      status: initialTask?.status ?? defaults?.status ?? 'todo',
      category: initialTask?.category ?? defaults?.category ?? 'Personal',
      projectId: initialTask?.projectId ?? defaults?.projectId ?? '',
      clientId: initialTask?.clientId ?? defaults?.clientId ?? '',
      dueDate: initialTask?.dueDate ?? defaults?.dueDate ?? todayISO(),
      startDate: initialTask?.startDate ?? defaults?.startDate ?? '',
      myDay: initialTask?.myDay ?? defaults?.myDay ?? false,
    })
  }, [open, initialTask, defaults, form])

  const selectedProjectId = form.watch('projectId')

  const { linkedClients, otherClients } = useMemo(() => {
    if (!selectedProjectId) {
      return { linkedClients: [] as Client[], otherClients: clients }
    }
    return {
      linkedClients: clients.filter((client) => client.projectIds.includes(selectedProjectId)),
      otherClients: clients.filter((client) => !client.projectIds.includes(selectedProjectId)),
    }
  }, [clients, selectedProjectId])

  const clientField = form.register('clientId')

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit({
      title: values.title,
      description: values.description,
      priority: values.priority,
      status: values.status,
      category: values.category,
      projectId: values.projectId || null,
      clientId: values.clientId || null,
      dueDate: values.dueDate || null,
      startDate: values.startDate || null,
      myDay: values.myDay,
    })
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initialTask ? 'Edit task' : 'Create task'}</DialogTitle>
          <DialogDescription>
            Capture the essentials so this work is easy to find and finish.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" {...form.register('title')} placeholder="What needs doing?" />
            {form.formState.errors.title ? (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea
              id="task-description"
              {...form.register('description')}
              placeholder="Optional context, links, or notes"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="task-priority">Priority</Label>
              <Select id="task-priority" {...form.register('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-status">Status</Label>
              <Select id="task-status" {...form.register('status')}>
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-category">Category</Label>
              <Select id="task-category" {...form.register('category')}>
                {TASK_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-project">Project</Label>
              <Select id="task-project" {...form.register('projectId')}>
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-client">Client</Label>
              <Select
                id="task-client"
                {...clientField}
                onChange={(event) => {
                  void clientField.onChange(event)
                  const nextClientId = event.target.value
                  if (!initialTask && nextClientId && !form.getValues('projectId')) {
                    const chosen = clients.find((item) => item.id === nextClientId)
                    if (chosen && chosen.projectIds.length === 1) {
                      form.setValue('projectId', chosen.projectIds[0])
                    }
                  }
                }}
              >
                <option value="">No client (shared)</option>
                {linkedClients.length > 0 ? (
                  <>
                    <optgroup label="Linked to this project">
                      {linkedClients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {getClientLabel(client)}
                        </option>
                      ))}
                    </optgroup>
                    {otherClients.length > 0 ? (
                      <optgroup label="Other clients">
                        {otherClients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {getClientLabel(client)}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </>
                ) : (
                  otherClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {getClientLabel(client)}
                    </option>
                  ))
                )}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="task-start">Start date</Label>
              <Input id="task-start" type="date" {...form.register('startDate')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-due">Due date</Label>
              <Input id="task-due" type="date" {...form.register('dueDate')} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" className="h-4 w-4 rounded border-border" {...form.register('myDay')} />
            Add to My Day
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{initialTask ? 'Save changes' : 'Create task'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
