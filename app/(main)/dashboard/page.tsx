'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/lib/api-client'
import { StatCard } from '@/components/ui/stat-card'
import { Skeleton } from '@/components/ui/skeleton'
import { DisponibilidadChart } from '@/components/dashboard/DisponibilidadChart'
import { AlertasPreventivo } from '@/components/dashboard/AlertasPreventivo'
import { Bus, Wrench, Package, DollarSign, BarChart3, AlertTriangle } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.stats,
    staleTime: 60 * 1000,
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard
              label="Flota operativa"
              value={`${stats?.flotaOperativa ?? 0}/${stats?.flotaTotal ?? 0}`}
              icon={Bus}
              variant={stats && stats.flotaOperativa / stats.flotaTotal < 0.8 ? 'warning' : 'success'}
              description={`${stats ? Math.round((stats.flotaOperativa / stats.flotaTotal) * 100) : 0}% disponible`}
            />
            <StatCard
              label="OTs abiertas"
              value={stats?.otsAbiertas ?? 0}
              icon={Wrench}
              variant={stats && stats.otsAbiertas > 10 ? 'warning' : 'default'}
              description="En proceso o pendientes"
            />
            <StatCard
              label="Stock crítico"
              value={stats?.stockCritico ?? 0}
              icon={Package}
              variant={stats && stats.stockCritico > 0 ? 'danger' : 'success'}
              description="Repuestos bajo mínimo"
            />
            <StatCard
              label="Costo mensual"
              value={stats ? formatCurrency(stats.costoMensual) : '$0'}
              icon={DollarSign}
              variant="info"
              description="Mantenimiento total"
            />
          </>
        )}
      </div>

      {/* Segunda fila */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard
              label="Disponibilidad"
              value={`${stats?.disponibilidad ?? 0}%`}
              icon={BarChart3}
              variant={stats && stats.disponibilidad >= 85 ? 'success' : 'warning'}
              description="Promedio últimos 7 días"
            />
            <StatCard
              label="Alertas preventivo"
              value={stats?.alertasPreventivo ?? 0}
              icon={AlertTriangle}
              variant={stats && stats.alertasPreventivo > 0 ? 'warning' : 'success'}
              description="Próximos o vencidos"
            />
          </>
        )}
      </div>

      {/* Charts & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Disponibilidad chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-800">Disponibilidad de flota</h3>
              <p className="text-xs text-zinc-400">Últimos 14 días</p>
            </div>
          </div>
          <DisponibilidadChart />
        </div>

        {/* Alertas preventivo */}
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-800">Alertas de mantenimiento</h3>
              <p className="text-xs text-zinc-400">Próximos y vencidos</p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <AlertasPreventivo />
          </div>
        </div>
      </div>
    </div>
  )
}
