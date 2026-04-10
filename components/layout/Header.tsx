'use client'

import { usePathname } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth-context'
import { dashboardApi } from '@/lib/api-client'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LogOut, Bell, User, AlertTriangle } from 'lucide-react'
import { NAV_ITEMS } from './nav-items'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatKm } from '@/lib/utils'

function useActiveModule() {
  const pathname = usePathname()
  const match = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(item.href + '/')
  )
  return match?.label ?? 'FleetOps'
}

export function Header() {
  const { user, logout } = useAuth()
  const activeModule = useActiveModule()

  const { data: alertas = [] } = useQuery({
    queryKey: ['alertas-preventivo'],
    queryFn: dashboardApi.alertasPreventivo,
    staleTime: 2 * 60 * 1000,
  })

  const alertasVencidas = alertas.filter((a) => a.estado === 'VENCIDO')
  const alertasProximas = alertas.filter((a) => a.estado === 'PROXIMO')
  const totalAlertas = alertas.length

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  return (
    <header className="h-12 border-b border-zinc-100 bg-white flex items-center justify-between px-6 flex-shrink-0">
      <p className="text-sm font-semibold text-zinc-800">{activeModule}</p>

      <div className="flex items-center gap-2">
        {/* Notification Bell */}
        <DropdownMenu>
          <DropdownMenuTrigger render={<button className="relative p-2 rounded-md text-zinc-500 hover:text-zinc-700 hover:bg-zinc-50 transition-colors" />}>
            <Bell size={16} />
            {totalAlertas > 0 && (
              <span className={cn(
                'absolute top-1 right-1 w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center leading-none',
                alertasVencidas.length > 0 ? 'bg-red-500' : 'bg-orange-500'
              )}>
                {totalAlertas > 9 ? '9+' : totalAlertas}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
            <DropdownMenuLabel className="flex items-center justify-between">
              <span>Alertas de mantenimiento</span>
              <span className="text-xs font-normal text-muted-foreground">{totalAlertas} activas</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {alertas.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                Sin alertas activas
              </div>
            ) : (
              alertas.slice(0, 8).map((alerta) => (
                <DropdownMenuItem key={alerta.id} render={<Link href="/mantenimiento/preventivo" className="flex gap-3 cursor-pointer py-3" />}>
                  <AlertTriangle
                    size={16}
                    className={cn(
                      'mt-0.5 flex-shrink-0',
                      alerta.estado === 'VENCIDO' ? 'text-red-500' : 'text-orange-500'
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-800 truncate">
                      {alerta.busCodigo} — {alerta.planNombre}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {alerta.estado === 'VENCIDO'
                        ? `Vencido hace ${Math.abs(alerta.kmRestante)} km`
                        : `Faltan ${formatKm(alerta.kmRestante)}`
                      }
                    </p>
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0',
                    alerta.estado === 'VENCIDO'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-orange-100 text-orange-700'
                  )}>
                    {alerta.estado}
                  </span>
                </DropdownMenuItem>
              ))
            )}
            {alertas.length > 8 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link href="/mantenimiento/preventivo" className="text-center text-sm text-blue-600 justify-center cursor-pointer" />}>
                  Ver todas ({alertas.length})
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full hover:bg-zinc-50 pr-2 transition-colors cursor-pointer">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-blue-500 text-white text-xs font-medium">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-medium text-zinc-700 leading-tight">{user?.name ?? 'Usuario'}</p>
              <p className="text-xs text-zinc-400 leading-tight capitalize">
                {user?.rol?.toLowerCase().replace('_', ' ') ?? ''}
              </p>
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              Mi perfil
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600" onClick={logout}>
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
