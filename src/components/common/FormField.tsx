import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type FormFieldProps = {
  id: string
  label: string
  children: ReactNode
  description?: string
  error?: string
  required?: boolean
  className?: string
}

export function FormField({
  id,
  label,
  children,
  description,
  error,
  required,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="text-[13px] font-medium text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[12px] text-danger" role="alert">
          {error}
        </p>
      ) : description ? (
        <p id={`${id}-hint`} className="text-meta">
          {description}
        </p>
      ) : null}
    </div>
  )
}
