'use client'

import { use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ordenesCompraApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { toast } from 'sonner'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { OCEstado } from '@/types'

const ESTADO_STYLES: Record<OCEstado, string> = {
  BORRADOR:         'bg-zinc-100 text-zinc-600',
  ENVIADA:          'bg-blue-100 text-blue-700',
  CONFIRMADA:       'bg-indigo-100 text-indigo-700',
  RECIBIDA_PARCIAL: 'bg-orange-100 text-orange-700',
  RECIBIDA:         'bg-emerald-100 text-emerald-700',
  ANULADA:          'bg-red-100 text-red-500',
}

const TRANSITIONS: Partial<Record<OCEstado, { label: string; next: OCEstado }>> = {
  BORRADOR:   { label: 'Enviar al proveedor',  next: 'ENVIADA' },
  ENVIADA:    { label: 'Confirmar recepción',   next: 'CONFIRMADA' },
  CONFIRMADA: { label: 'Marcar recibida',       next: 'RECIBIDA' },
}

export default function OCDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const qc = useQueryClient()

  const { data: oc, isLoading } = useQuery({
    queryKey: ['oc', id],
    queryFn: () => ordenesCompraApi.get(id),
  })

  const cambiarEstado = useMutation({
    mutationFn: (estado: OCEstado) => ordenesCompraApi.update(id, { estado }),
    onSuccess: (data) => {
      toast.success(`OC actualizada a ${data.estado.replace('_', ' ')}`)
      qc.invalidateQueries({ queryKey: ['oc', id] })
      qc.invalidateQueries({ queryKey: ['ordenes-compra'] })
    },
  })

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (!oc) return <p className="text-zinc-500 text-sm">Orden de compra no encontrada.</p>

  const transition = TRANSITIONS[oc.estado]
  const total = oc.detalles.reduce((acc, d) => acc + d.cantidad * d.precioUnitario, 0)

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/ordenes-compra" className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900">OC-{oc.numero}</h1>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', ESTADO_STYLES[oc.estado])}>
                {oc.estado.replace('_', ' ')}
              </span>
            </div>
            {oc.requisicionNumero && (
              <p className="text-sm text-zinc-500">
                Desde requisición{' '}
                <Link href={`/requisiciones/${oc.requisicionId}`} className="text-blue-600 hover:underline">
                  REQ-{oc.requisicionNumero}
                </Link>
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {transition && (
            <Button size="sm" onClick={() => cambiarEstado.mutate(transition.next)} disabled={cambiarEstado.isPending}>
              {transition.label}
            </Button>
          )}
        </div>
      </div>

      {/* Info proveedor */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-zinc-700 mb-3">Proveedor y entrega</h3>
        <dl className="grid grid-cols-3 gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-zinc-400">Proveedor</dt>
            <dd className="font-medium text-zinc-800">{oc.proveedorNombre ?? 'Sin asignar'}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Entrega estimada</dt>
            <dd className="text-zinc-700">{oc.fechaEntregaEsperada ? formatDate(oc.fechaEntregaEsperada) : '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">Total</dt>
            <dd className="font-mono font-semibold text-zinc-900">{formatCurrency(total)}</dd>
          </div>
        </dl>
      </div>

      {/* Detalles */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-700">Repuestos ({oc.detalles.length})</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 text-xs text-zinc-400">
              <th className="py-1.5 text-left font-medium">Código</th>
              <th className="py-1.5 text-left font-medium">Repuesto</th>
              <th className="py-1.5 text-right font-medium">Solicitado</th>
              <th className="py-1.5 text-right font-medium">Recibido</th>
              <th className="py-1.5 text-right font-medium">Costo unit.</th>
              <th className="py-1.5 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {oc.detalles.map((d) => (
              <tr key={d.id} className="border-b border-zinc-50 last:border-0">
                <td className="py-1.5 font-mono text-xs text-zinc-500">{d.repuestoCodigo}</td>
                <td className="py-1.5 text-zinc-700">{d.repuestoNombre}</td>
                <td className="py-1.5 text-right text-zinc-600">{d.cantidad}</td>
                <td className={cn('py-1.5 text-right font-medium',
                  (d.cantidadRecibida ?? 0) < d.cantidad ? 'text-orange-600' : 'text-emerald-600'
                )}>
                  {d.cantidadRecibida ?? 0}
                </td>
                <td className="py-1.5 text-right font-mono text-zinc-600">{formatCurrency(d.precioUnitario)}</td>
                <td className="py-1.5 text-right font-mono font-semibold text-zinc-700">
                  {formatCurrency(d.cantidad * d.precioUnitario)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recepción parcial */}
      {(oc.estado === 'CONFIRMADA' || oc.estado === 'RECIBIDA_PARCIAL') && (
        <div className="bg-orange-50 rounded-xl border border-orange-100 p-5">
          <p className="text-sm font-semibold text-orange-800 mb-2">Pendiente recepción</p>
          <p className="text-xs text-orange-700">
            Registra la recepción de cada repuesto cuando llegue el pedido. Al completar todos los ítems, la OC se marcará como RECIBIDA automáticamente.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 text-orange-700 border-orange-200 hover:bg-orange-100"
            onClick={() => cambiarEstado.mutate('RECIBIDA')}
            disabled={cambiarEstado.isPending}
          >
            Marcar todo como recibido
          </Button>
        </div>
      )}
    </div>
  )
}
