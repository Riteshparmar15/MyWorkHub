import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { prefetchRoute } from '@/lib/lazy-pages'
import { quickCreateActions } from '@/lib/navigation'

export function QuickCreateMenu() {
  const navigate = useNavigate()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="mint" size="sm" className="gap-1" aria-label="Quick create">
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Create</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-[12px] font-medium text-muted-foreground">
          Quick create
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {quickCreateActions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            onMouseEnter={() => prefetchRoute(action.href)}
            onClick={() => navigate(action.href)}
            className="flex flex-col items-start gap-0.5 py-2"
          >
            <span className="text-[13px] font-medium">{action.label}</span>
            <span className="text-[11px] text-muted-foreground">{action.description}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
