'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ordenesCompraApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { FileText, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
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

// 4-step tracker
const STEPS: { label: string; estados: OCEstado[] }[] = [
  { label: 'Borrador',   estados: ['BORRADOR'] },
  { label: 'Enviada',    estados: ['ENVIADA'] },
  { label: 'Confirmada', estados: ['CONFIRMADA', 'RECIBIDA_PARCIAL'] },
  { label: 'Recibida',   estados: ['RECIBIDA'] },
]

function StepTracker({ estado }: { estado: OCEstado }) {
  const currentStep = STEPS.findIndex((s) => s.estados.includes(estado))
  return (
    <div className="flex items-center gap-0">
      {STEPS.map((step, i) => {
        const done = i <= currentStep
        return (
          <div key={step.label} className="flex items-center">
            <div className={cn(
              'w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center',
              done ? 'bg-blue-600 text-white' : 'bg-zinc-200 text-zinc-400'
            )}>
              {i + 1}
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn('h-0.5 w-6', done ? 'bg-blue-600' : 'bg-zinc-200')} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function OrdenesCompraPage() {
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['ordenes-compra', page],
    queryFn: () => ordenesCompraApi.list({ page, limit: 20 }),
  })

  const ocs = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Órdenes de compra</h1>
          <p className="text-sm text-zinc-500">{meta?.total ?? 0} órdenes</p>
        </div>
        <LinkButton href="/ordenes-compra/nueva"><Plus size={16} className="mr-2" />Nueva OC</LinkButton>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">N°</TableHead>
              <TableHead className="font-semibold text-zinc-600">Proveedor</TableHead>
              <TableHead className="font-semibold text-zinc-600">Req. origen</TableHead>
              <TableHead className="font-semibold text-zinc-600">Items</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Total</TableHead>
              <TableHead className="font-semibold text-zinc-600">Entrega</TableHead>
              <TableHead className="font-semibold text-zinc-600">Progreso</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : ocs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={FileText} title="Sin órdenes de compra" />
                </TableCell>
              </TableRow>
            ) : (
              ocs.map((oc) => (
                <TableRow key={oc.id} className="hover:bg-zinc-50 cursor-pointer" onClick={() => { window.location.href = `/ordenes-compra/${oc.id}` }}>
                  <TableCell className="font-mono text-xs text-zinc-500">{oc.numero}</TableCell>
                  <TableCell className="text-sm font-medium text-zinc-800">{oc.proveedorNombre}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{oc.requisicionNumero ?? '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{oc.detalles.length}</TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold">{formatCurrency(oc.totalOrden)}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{oc.fechaEntregaEsperada ? formatDate(oc.fechaEntregaEsperada) : '—'}</TableCell>
                  <TableCell><StepTracker estado={oc.estado} /></TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ESTADO_STYLES[oc.estado])}>
                      {oc.estado.replace('_', ' ')}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.pages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></Button>
          <span className="text-sm text-zinc-500">{page} / {meta.pages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></Button>
        </div>
      )}
    </div>
  )
}
