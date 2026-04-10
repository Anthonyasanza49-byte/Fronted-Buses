import { cn } from '@/lib/utils'
import { type LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center gap-4', className)}>
      <div className="w-14 h-14 rounded-full bg-zinc-100 flex items-center justify-center">
        <Icon size={24} className="text-zinc-400" />
      </div>
      <div>
        <p className="text-sm font-semibold text-zinc-700">{title}</p>
        {description && <p className="text-sm text-zinc-400 mt-1 max-w-xs">{description}</p>}
      </div>
      {action}
    </div>
  )
}
