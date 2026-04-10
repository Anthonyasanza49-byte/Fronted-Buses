'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { NAV_ITEMS, NAV_GROUPS } from './nav-items'
import { useAuth } from '@/lib/auth-context'
import { canAccess } from '@/lib/authorization'
import {
  LayoutDashboard, Bus, Package, Calendar, Wrench, ClipboardList,
  ShoppingCart, TrendingUp, FileText, Settings, Users, BarChart3,
  Circle, ChevronLeft, ChevronRight, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard, Bus, Package, Calendar, Wrench, ClipboardList,
  ShoppingCart, TrendingUp, FileText, Settings, Users, BarChart3, Circle,
}

export function Sidebar() {
  const pathname = usePathname()
  const { user } = useAuth()
  const [collapsed, setCollapsed] = useState(false)

  // Filter items based on user role
  const visibleItems = NAV_ITEMS.filter((item) =>
    !user || canAccess(item.view, user.rol)
  )

  // Group items
  const groupOrder = ['principal', 'mantenimiento', 'compras', 'analisis', 'config']
  const grouped = groupOrder.map((g) => ({
    key: g,
    label: NAV_GROUPS[g],
    items: visibleItems.filter((i) => i.group === g),
  })).filter((g) => g.items.length > 0)

  return (
    <aside
      className={cn(
        'min-h-screen bg-zinc-950 text-white flex flex-col flex-shrink-0 border-r border-zinc-800 transition-all duration-200',
        collapsed ? 'w-16' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={cn(
        'flex items-center border-b border-zinc-800 h-12 flex-shrink-0',
        collapsed ? 'justify-center px-0' : 'gap-3 px-4'
      )}>
        <div className="w-7 h-7 bg-blue-500 rounded-md flex items-center justify-center flex-shrink-0">
          <Bus size={14} className="text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="font-semibold text-sm leading-tight text-white truncate">FleetOps</p>
            <p className="text-xs text-zinc-500 leading-tight truncate">Gestión de Flota</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-4">
        {grouped.map(({ key, label, items }) => (
          <div key={key}>
            {label && !collapsed && (
              <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                {label}
              </p>
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon]
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-md text-sm transition-colors relative',
                      collapsed ? 'justify-center h-9 w-full' : 'px-3 py-2',
                      isActive
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-100'
                    )}
                  >
                    {isActive && !collapsed && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-blue-500 rounded-r-full" />
                    )}
                    {Icon && <Icon size={16} className="flex-shrink-0" />}
                    {!collapsed && (
                      <span className="font-medium flex-1 truncate">{item.label}</span>
                    )}
                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="bg-zinc-700 text-zinc-200 text-xs rounded-full px-1.5 py-0.5 leading-none">
                        {item.badge}
                      </span>
                    )}
                    {collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-blue-500 rounded-full" />
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div className="px-2 py-3 border-t border-zinc-800">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            'flex items-center gap-2 w-full rounded-md px-3 py-2 text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors',
            collapsed && 'justify-center px-0'
          )}
        >
          {collapsed ? <ChevronRight size={16} /> : (
            <>
              <ChevronLeft size={16} />
              <span className="text-xs">Colapsar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
