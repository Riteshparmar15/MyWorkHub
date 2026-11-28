import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type ShortcutsHelpProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const groups = [
  {
    title: 'General',
    items: [
      { keys: 'Ctrl/Cmd + K', action: 'Open command palette' },
      { keys: 'Ctrl/Cmd + N', action: 'New task' },
      { keys: '?', action: 'Show keyboard shortcuts' },
    ],
  },
  {
    title: 'Go to (press G, then…)',
    items: [
      { keys: 'G then D', action: 'Dashboard' },
      { keys: 'G then M', action: 'My Day' },
      { keys: 'G then I', action: 'Inbox' },
      { keys: 'G then T', action: 'Tasks' },
      { keys: 'G then P', action: 'Projects' },
      { keys: 'G then C', action: 'Calendar' },
      { keys: 'G then N', action: 'Notes' },
      { keys: 'G then A', action: 'Analytics' },
      { keys: 'G then S', action: 'Settings' },
    ],
  },
]

export function ShortcutsHelp({ open, onOpenChange }: ShortcutsHelpProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Move faster across MyWorkHub without leaving the keyboard.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {group.title}
              </p>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.keys}
                    className="flex items-center justify-between gap-3 rounded-md px-1 py-1.5 text-[13px]"
                  >
                    <span className="text-foreground">{item.action}</span>
                    <kbd className="rounded border border-border bg-surface-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      {item.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
