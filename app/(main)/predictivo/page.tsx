'use client'

import { useQuery } from '@tanstack/react-query'
import { predictivoApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PrediccionFalla } from '@/types'

function ProbBar({ value }: { value: number }) {
  const color = value >= 70 ? '#ef4444' : value >= 40 ? '#f59e0b' : '#10b981'
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
      <span className="text-sm font-bold w-10 text-right" style={{ color }}>{value}%</span>
    </div>
  )
}

export default function PredictivoPage() {
  const { data: predicciones = [], isLoading } = useQuery({
    queryKey: ['predictivo'],
    queryFn: predictivoApi.list,
  })

  const sorted = [...predicciones].sort((a, b) => b.probabilidad - a.probabilidad)

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Mantenimiento predictivo</h1>
        <p className="text-sm text-zinc-500">Predicción de fallas basada en historial de órdenes de trabajo</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="Sin datos predictivos"
          description="El análisis predictivo requiere historial de órdenes de trabajo."
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((p) => {
            const urgency = p.probabilidad >= 70 ? 'danger' : p.probabilidad >= 40 ? 'warning' : 'ok'
            return (
              <div
                key={`${p.busId}-${p.sistema}`}
                className={cn(
                  'bg-white rounded-xl border shadow-sm p-5',
                  urgency === 'danger' ? 'border-red-200' : urgency === 'warning' ? 'border-orange-200' : 'border-zinc-100'
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-zinc-900">{p.busCodigo}</p>
                      <span className="text-xs text-zinc-400">·</span>
                      <p className="text-sm text-zinc-600">{p.busNombre}</p>
                      {urgency === 'danger' && (
                        <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold">URGENTE</span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{p.busModelo}</p>
                  </div>
                  <div className="text-right text-xs text-zinc-400">
                    {p.diasRestantes !== null && <p>~{p.diasRestantes} días</p>}
                    {p.kmRestantes !== null && <p>~{p.kmRestantes.toLocaleString('es-CO')} km</p>}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-zinc-500 mb-1">
                      Sistema: <span className="font-medium text-zinc-700">{p.sistema}</span>
                    </p>
                    <p className="text-xs text-zinc-500">
                      Factor: <span className="font-medium text-zinc-700">{p.factor}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 mb-2">Probabilidad de falla</p>
                    <ProbBar value={p.probabilidad} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
