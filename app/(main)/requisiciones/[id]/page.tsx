'use client'

import { use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { requisicionesApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { toast } from 'sonner'
import { ChevronLeft, CheckCircle, XCircle, Send } from 'lucide-react'
import Link from 'next/link'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { ReqEstado } from '@/types'

const ESTADO_STYLES: Record<ReqEstado, string> = {
  BORRADOR:  'bg-zinc-100 text-zinc-600',
  ENVIADA:   'bg-blue-100 text-blue-700',
  APROBADA:  'bg-emerald-100 text-emerald-700',
  RECHAZADA: 'bg-red-100 text-red-700',
  EN_COMPRA: 'bg-orange-100 text-orange-700',
  RECIBIDA:  'bg-teal-100 text-teal-700',
  CERRADA:   'bg-zinc-100 text-zinc-500',
}

export default function RequisicionDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const qc = useQueryClient()

  const { data: req, isLoading } = useQuery({
    queryKey: ['requisicion', id],
    queryFn: () => requisicionesApi.get(id),
  })

  const enviar = useMutation({
    mutationFn: () => requisicionesApi.enviar(id),
    onSuccess: () => { toast.success('Requisición enviada'); qc.invalidateQueries({ queryKey: ['requisicion', id] }) },
  })

  const aprobar = useMutation({
    mutationFn: () => requisicionesApi.aprobar(id),
    onSuccess: () => { toast.success('Requisición aprobada'); qc.invalidateQueries({ queryKey: ['requisicion', id] }) },
  })

  const rechazar = useMutation({
    mutationFn: () => requisicionesApi.rechazar(id, 'Rechazada desde panel de detalle'),
    onSuccess: () => { toast.success('Requisición rechazada'); qc.invalidateQueries({ queryKey: ['requisicion', id] }) },
  })

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (!req) return <p className="text-zinc-500 text-sm">Requisición no encontrada.</p>

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/requisiciones" className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900">REQ-{req.numero}</h1>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', ESTADO_STYLES[req.estado])}>
                {req.estado.replace('_', ' ')}
              </span>
            </div>
            {req.titulo && <p className="text-sm text-zinc-500">{req.titulo}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {req.estado === 'BORRADOR' && (
            <Button size="sm" variant="outline" onClick={() => enviar.mutate()} disabled={enviar.isPending}>
              <Send size={14} className="mr-2" />Enviar
            </Button>
          )}
          {req.estado === 'ENVIADA' && (
            <>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => aprobar.mutate()} disabled={aprobar.isPending}>
                <CheckCircle size={14} className="mr-2" />Aprobar
              </Button>
              <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => rechazar.mutate()} disabled={rechazar.isPending}>
                <XCircle size={14} className="mr-2" />Rechazar
              </Button>
            </>
          )}
          {req.estado === 'APROBADA' && (
            <LinkButton href={`/ordenes-compra/nueva?requisicionId=${req.id}`} size="sm">
              Generar OC
            </LinkButton>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-zinc-700 mb-3">Información</h3>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-zinc-400">Solicitante</dt>
            <dd className="font-medium text-zinc-800">{req.solicitanteNombre}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Fecha</dt>
            <dd className="text-zinc-700">{formatDate(req.createdAt)}</dd>
          </div>
          {req.otNumero && (
            <div>
              <dt className="text-xs text-zinc-400">OT relacionada</dt>
              <dd className="text-zinc-700">OT-{req.otNumero}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-zinc-400">Total estimado</dt>
            <dd className="font-mono font-semibold text-zinc-900">{formatCurrency(req.totalEstimado)}</dd>
          </div>
          {req.motivoRechazo && (
            <div className="col-span-2">
              <dt className="text-xs text-zinc-400">Motivo de rechazo</dt>
              <dd className="text-red-600 font-medium">{req.motivoRechazo}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Repuestos */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-700">Repuestos solicitados ({req.detalles.length})</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-xs text-zinc-400">
              <th className="py-1.5 text-left font-medium">Código</th>
              <th className="py-1.5 text-left font-medium">Repuesto</th>
              <th className="py-1.5 text-right font-medium">Cantidad</th>
              <th className="py-1.5 text-right font-medium">Cant. aprobada</th>
              <th className="py-1.5 text-right font-medium">P. unitario</th>
            </tr>
          </thead>
          <tbody>
            {req.detalles.map((d) => (
              <tr key={d.id} className="border-b border-zinc-50 last:border-0">
                <td className="py-1.5 font-mono text-xs text-zinc-500">{d.repuestoCodigo}</td>
                <td className="py-1.5 text-zinc-700">{d.repuestoNombre}</td>
                <td className="py-1.5 text-right text-zinc-600">{d.cantidad}</td>
                <td className="py-1.5 text-right font-medium text-zinc-600">{d.cantidadAprobada ?? '—'}</td>
                <td className="py-1.5 text-right font-mono text-zinc-600">{d.precioEstimado ? formatCurrency(d.precioEstimado) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
