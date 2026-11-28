import { useTheme } from 'next-themes'
import { Toaster } from 'sonner'

export function AppToaster() {
  const { resolvedTheme } = useTheme()

  return (
    <Toaster
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="top-right"
      closeButton
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            'border border-border bg-card text-foreground shadow-elevated rounded-lg text-[13px]',
          title: 'text-foreground font-medium',
          description: 'text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-muted text-foreground',
          closeButton: 'border-border bg-card text-muted-foreground',
        },
      }}
    />
  )
}
