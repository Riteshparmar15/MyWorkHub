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
import {
  PRIORITIES,
  PROJECT_STATUSES,
  TASK_CATEGORIES,
  todayISO,
} from '@/lib/workspace-utils'
import type { Project, ProjectDraft } from '@/types'

const projectSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  description: z.string(),
  category: z.enum(['Office', 'Freelance', 'Personal', 'Learning', 'Business']),
  status: z.enum(['planning', 'active', 'on_hold', 'completed', 'archived']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  progress: z.number().min(0).max(100),
  startDate: z.string().min(1, 'Start date is required'),
  deadline: z.string(),
})

type ProjectFormValues = z.infer<typeof projectSchema>

type ProjectFormDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialProject?: Project | null
  onSubmit: (draft: ProjectDraft) => void
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  initialProject,
  onSubmit,
}: ProjectFormDialogProps) {
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: '',
      description: '',
      category: 'Personal',
      status: 'planning',
      priority: 'medium',
      progress: 0,
      startDate: todayISO(),
      deadline: '',
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      name: initialProject?.name ?? '',
      description: initialProject?.description ?? '',
      category: initialProject?.category ?? 'Personal',
      status: initialProject?.status ?? 'planning',
      priority: initialProject?.priority ?? 'medium',
      progress: initialProject?.progress ?? 0,
      startDate: initialProject?.startDate ?? todayISO(),
      deadline: initialProject?.deadline ?? '',
    })
  }, [open, initialProject, form])

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit({
      name: values.name,
      description: values.description,
      category: values.category,
      status: values.status,
      priority: values.priority,
      progress: values.progress,
      startDate: values.startDate,
      deadline: values.deadline || null,
    })
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initialProject ? 'Edit project' : 'Create project'}</DialogTitle>
          <DialogDescription>
            Define the outcome, timeline, and priority for this workstream.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" {...form.register('name')} placeholder="Project name" />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              {...form.register('description')}
              placeholder="What does success look like?"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="project-category">Category</Label>
              <Select id="project-category" {...form.register('category')}>
                {TASK_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-status">Status</Label>
              <Select id="project-status" {...form.register('status')}>
                {PROJECT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="project-priority">Priority</Label>
              <Select id="project-priority" {...form.register('priority')}>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-progress">Progress %</Label>
              <Input
                id="project-progress"
                type="number"
                min={0}
                max={100}
                {...form.register('progress', { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="project-start">Start date</Label>
              <Input id="project-start" type="date" {...form.register('startDate')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-deadline">Deadline</Label>
              <Input id="project-deadline" type="date" {...form.register('deadline')} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{initialProject ? 'Save changes' : 'Create project'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
