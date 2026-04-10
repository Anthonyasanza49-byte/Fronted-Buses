import { cn } from '@/lib/utils'
import { type LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react'

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info'

interface StatCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  variant?: Variant
  trend?: number
  trendLabel?: string
  description?: string
  className?: string
}

const variantStyles: Record<Variant, { icon: string; badge: string; text: string }> = {
  default:  { icon: 'bg-zinc-100 text-zinc-600',    badge: 'bg-zinc-50  text-zinc-600',   text: 'text-zinc-800' },
  success:  { icon: 'bg-emerald-50 text-emerald-600', badge: 'bg-emerald-50 text-emerald-700', text: 'text-emerald-800' },
  warning:  { icon: 'bg-orange-50 text-orange-600',  badge: 'bg-orange-50 text-orange-700',  text: 'text-orange-800' },
  danger:   { icon: 'bg-red-50    text-red-600',     badge: 'bg-red-50   text-red-700',     text: 'text-red-800' },
  info:     { icon: 'bg-blue-50   text-blue-600',    badge: 'bg-blue-50  text-blue-700',    text: 'text-blue-800' },
}

export function StatCard({
  label, value, icon: Icon, variant = 'default', trend, trendLabel, description, className,
}: StatCardProps) {
  const styles = variantStyles[variant]

  return (
    <div className={cn(
      'bg-white rounded-xl border border-zinc-100 shadow-sm p-5 flex flex-col gap-3',
      className
    )}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">{label}</p>
        {Icon && (
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', styles.icon)}>
            <Icon size={16} />
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-bold text-zinc-900 leading-none">{value}</p>

        {trend !== undefined && (
          <div className={cn('flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full', styles.badge)}>
            {trend > 0 ? <TrendingUp size={11} /> : trend < 0 ? <TrendingDown size={11} /> : <Minus size={11} />}
            <span>{trend > 0 ? '+' : ''}{trend}%</span>
          </div>
        )}
      </div>

      {(trendLabel || description) && (
        <p className="text-xs text-zinc-400">{trendLabel ?? description}</p>
      )}
    </div>
  )
}
