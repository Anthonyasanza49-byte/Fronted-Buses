'use client'

import { use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { otApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { toast } from 'sonner'
import { ChevronLeft, Wrench } from 'lucide-react'
import Link from 'next/link'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { OTEstado, OTPrioridad } from '@/types'

const ESTADO_STYLES: Record<OTEstado, string> = {
  ABIERTA:     'bg-blue-100 text-blue-700',
  EN_PROCESO:  'bg-orange-100 text-orange-700',
  PAUSADA:     'bg-zinc-100 text-zinc-600',
  CERRADA:     'bg-emerald-100 text-emerald-700',
  ANULADA:     'bg-red-100 text-red-500',
}

const PRIORIDAD_STYLES: Record<OTPrioridad, string> = {
  BAJA:    'bg-zinc-100 text-zinc-500',
  NORMAL:  'bg-blue-100 text-blue-700',
  ALTA:    'bg-orange-100 text-orange-700',
  URGENTE: 'bg-red-100 text-red-700',
}

const ESTADO_TRANSITIONS: Partial<Record<OTEstado, { label: string; next: OTEstado }>> = {
  ABIERTA:    { label: 'Iniciar trabajo', next: 'EN_PROCESO' },
  EN_PROCESO: { label: 'Cerrar OT',       next: 'CERRADA' },
}

export default function OTDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const qc = useQueryClient()

  const { data: ot, isLoading } = useQuery({
    queryKey: ['ot', id],
    queryFn: () => otApi.get(id),
  })

  const cambiarEstado = useMutation({
    mutationFn: (estado: OTEstado) => otApi.update(id, { estado }),
    onSuccess: (data) => {
      toast.success(`OT marcada como ${data.estado.replace('_', ' ')}`)
      qc.invalidateQueries({ queryKey: ['ot', id] })
      qc.invalidateQueries({ queryKey: ['ordenes-trabajo'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (!ot) return <p className="text-zinc-500 text-sm">Orden de trabajo no encontrada.</p>

  const transition = ESTADO_TRANSITIONS[ot.estado]

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/mantenimiento/ordenes-trabajo" className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900">OT-{ot.numero}</h1>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', ESTADO_STYLES[ot.estado])}>
                {ot.estado.replace('_', ' ')}
              </span>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', PRIORIDAD_STYLES[ot.prioridad])}>
                {ot.prioridad}
              </span>
            </div>
            <p className="text-sm text-zinc-500">{ot.titulo}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {transition && (
            <Button size="sm" onClick={() => cambiarEstado.mutate(transition.next)} disabled={cambiarEstado.isPending}>
              <Wrench size={14} className="mr-2" />{transition.label}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        {/* Info general */}
        <div className="col-span-2 bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700">Información general</h3>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            {([
              ['Bus', ot.bus?.codigo ?? '—'],
              ['Tipo', ot.tipo],
              ['Técnico', ot.tecnicoNombre ?? '—'],
              ['Km inicio', ot.kmInicio ? `${ot.kmInicio.toLocaleString('es-CO')} km` : '—'],
              ['Fecha abierta', formatDate(ot.fechaAbierta)],
              ['Fecha cierre', ot.fechaCierre ? formatDate(ot.fechaCierre) : '—'],
            ] as [string, string][]).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <dt className="text-zinc-400">{k}</dt>
                <dd className="font-medium text-zinc-700 text-right">{v}</dd>
              </div>
            ))}
          </dl>
          {ot.descripcion && (
            <div className="pt-2 border-t border-zinc-50">
              <p className="text-xs text-zinc-400 mb-1">Descripción</p>
              <p className="text-sm text-zinc-700">{ot.descripcion}</p>
            </div>
          )}
        </div>

        {/* Costos */}
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700">Costos</h3>
          <dl className="space-y-2 text-sm">
            {[
              ['Mano de obra', formatCurrency(ot.costoManoObra)],
              ['Repuestos', formatCurrency(ot.costoRepuestos)],
              ['Otros', formatCurrency(ot.costoOtros)],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between">
                <dt className="text-zinc-400">{k}</dt>
                <dd className="font-mono text-zinc-700">{String(v)}</dd>
              </div>
            ))}
            <div className="flex justify-between font-semibold border-t border-zinc-100 pt-2">
              <dt className="text-zinc-700">Total</dt>
              <dd className="font-mono text-zinc-900">{formatCurrency(ot.costoTotal)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Detalles de trabajo */}
      {ot.detalles && ot.detalles.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700">Trabajos realizados ({ot.detalles.length})</h3>
          <div className="space-y-2">
            {ot.detalles.map((d) => (
              <div key={d.id} className="flex items-center gap-3 text-sm py-1 border-b border-zinc-50 last:border-0">
                <span className="text-zinc-600 flex-1">{d.descripcion}</span>
                {d.tecnico && <span className="text-xs text-zinc-400">({d.tecnico})</span>}
                {d.costo > 0 && <span className="text-xs text-zinc-400 font-mono">{formatCurrency(d.costo)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Repuestos usados */}
      {ot.repuestosUsados && ot.repuestosUsados.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700">Repuestos utilizados</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-xs text-zinc-400">
                <th className="py-1.5 text-left font-medium">Código</th>
                <th className="py-1.5 text-left font-medium">Repuesto</th>
                <th className="py-1.5 text-right font-medium">Cantidad</th>
                <th className="py-1.5 text-right font-medium">Costo unit.</th>
                <th className="py-1.5 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {ot.repuestosUsados.map((r) => (
                <tr key={r.id} className="border-b border-zinc-50 last:border-0">
                  <td className="py-1.5 font-mono text-xs text-zinc-500">{r.repuestoCodigo}</td>
                  <td className="py-1.5 text-zinc-700">{r.repuestoNombre}</td>
                  <td className="py-1.5 text-right text-zinc-600">{r.cantidad}</td>
                  <td className="py-1.5 text-right font-mono text-zinc-600">{formatCurrency(r.costoUnitario)}</td>
                  <td className="py-1.5 text-right font-mono font-semibold text-zinc-700">
                    {formatCurrency(r.cantidad * r.costoUnitario)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
