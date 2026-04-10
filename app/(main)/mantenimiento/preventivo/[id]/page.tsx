'use client'

import { use } from 'react'
import { useQuery } from '@tanstack/react-query'
import { preventivoApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { LinkButton } from '@/components/ui/link-button'
import { ChevronLeft, AlertTriangle, CheckCircle, Clock } from 'lucide-react'
import Link from 'next/link'
import { cn, formatKm, formatDate } from '@/lib/utils'
import type { PrevEstado } from '@/types'

const ESTADO_STYLES: Record<PrevEstado, string> = {
  PENDIENTE:  'bg-zinc-100 text-zinc-600',
  PROXIMO:    'bg-orange-100 text-orange-700',
  VENCIDO:    'bg-red-100 text-red-700',
  COMPLETADO: 'bg-emerald-100 text-emerald-700',
}

export default function PreventivoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  const { data: plan, isLoading } = useQuery({
    queryKey: ['preventivo', id],
    queryFn: () => preventivoApi.get(id),
  })

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (!plan) return <p className="text-zinc-500 text-sm">Plan no encontrado.</p>

  const kmRestante = plan.kmProximoMant - plan.bus.kmActual

  const estadoIcon = plan.estado === 'VENCIDO'
    ? <AlertTriangle size={16} className="text-red-500" />
    : plan.estado === 'PROXIMO'
    ? <AlertTriangle size={16} className="text-orange-500" />
    : plan.estado === 'COMPLETADO'
    ? <CheckCircle size={16} className="text-emerald-500" />
    : <Clock size={16} className="text-zinc-400" />

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/mantenimiento/preventivo" className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900">{plan.nombre}</h1>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1', ESTADO_STYLES[plan.estado])}>
                {estadoIcon}
                {plan.estado}
              </span>
            </div>
            <p className="text-sm text-zinc-500">
              Bus: <Link href={`/buses/${plan.busId}`} className="text-blue-600 hover:underline">{plan.bus.codigo}</Link>
            </p>
          </div>
        </div>
        {(plan.estado === 'VENCIDO' || plan.estado === 'PROXIMO') && !plan.otId && (
          <LinkButton
            href={`/mantenimiento/ordenes-trabajo/nuevo?preventivoId=${plan.id}&bus=${plan.busId}&tipo=PREVENTIVO`}
            size="sm"
          >
            Generar OT
          </LinkButton>
        )}
      </div>

      {/* Datos del plan */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-zinc-700 mb-4">Datos del plan</h3>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-zinc-400 mb-0.5">Km actual del bus</dt>
            <dd className="font-mono font-semibold text-zinc-800">{formatKm(plan.bus.kmActual)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400 mb-0.5">Próximo mantenimiento</dt>
            <dd className="font-mono font-semibold text-zinc-800">{formatKm(plan.kmProximoMant)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400 mb-0.5">Km restantes</dt>
            <dd className={cn('font-mono font-semibold', kmRestante <= 0 ? 'text-red-600' : kmRestante <= plan.alertaKm ? 'text-orange-600' : 'text-emerald-600')}>
              {kmRestante <= 0
                ? `Vencido (−${formatKm(Math.abs(kmRestante))})`
                : formatKm(kmRestante)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400 mb-0.5">Alerta anticipada</dt>
            <dd className="text-zinc-700">{formatKm(plan.alertaKm)} / {plan.alertaDias} días</dd>
          </div>
          {plan.intervaloKm && (
            <div>
              <dt className="text-xs text-zinc-400 mb-0.5">Intervalo</dt>
              <dd className="text-zinc-700">Cada {formatKm(plan.intervaloKm)}</dd>
            </div>
          )}
          {plan.actividadNombre && (
            <div>
              <dt className="text-xs text-zinc-400 mb-0.5">Actividad</dt>
              <dd className="text-zinc-700">{plan.actividadNombre}</dd>
            </div>
          )}
          {plan.fechaProximoMant && (
            <div>
              <dt className="text-xs text-zinc-400 mb-0.5">Fecha próximo mant.</dt>
              <dd className="text-zinc-700">{formatDate(plan.fechaProximoMant)}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* OT vinculada */}
      {plan.otId && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-zinc-700 mb-3">Orden de trabajo vinculada</h3>
          <Link href={`/mantenimiento/ordenes-trabajo/${plan.otId}`} className="text-sm text-blue-600 hover:underline">
            Ver OT vinculada →
          </Link>
        </div>
      )}
    </div>
  )
}
