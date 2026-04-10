'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { requisicionesApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ShoppingCart, Plus, ChevronLeft, ChevronRight, CheckCircle, XCircle } from 'lucide-react'
import Link from 'next/link'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { ReqEstado } from '@/types'
import { toast } from 'sonner'

const ESTADO_STYLES: Record<ReqEstado, string> = {
  BORRADOR:  'bg-zinc-100 text-zinc-600',
  ENVIADA:   'bg-blue-100 text-blue-700',
  APROBADA:  'bg-emerald-100 text-emerald-700',
  RECHAZADA: 'bg-red-100 text-red-700',
  EN_COMPRA: 'bg-orange-100 text-orange-700',
  RECIBIDA:  'bg-teal-100 text-teal-700',
  CERRADA:   'bg-zinc-100 text-zinc-500',
}

const FILTER_TABS = [
  { label: 'Todas', value: '' },
  { label: 'Enviadas', value: 'ENVIADA' },
  { label: 'Aprobadas', value: 'APROBADA' },
  { label: 'En compra', value: 'EN_COMPRA' },
]

export default function RequisicionesPage() {
  const [estado, setEstado] = useState('')
  const [page, setPage] = useState(1)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['requisiciones', { estado, page }],
    queryFn: () => requisicionesApi.list({ estado: estado || undefined, page, limit: 20 }),
  })

  const aprobar = useMutation({
    mutationFn: (id: string) => requisicionesApi.aprobar(id),
    onSuccess: () => { toast.success('Requisición aprobada'); qc.invalidateQueries({ queryKey: ['requisiciones'] }) },
  })

  const rechazar = useMutation({
    mutationFn: (id: string) => requisicionesApi.rechazar(id, 'Rechazada desde panel'),
    onSuccess: () => { toast.success('Requisición rechazada'); qc.invalidateQueries({ queryKey: ['requisiciones'] }) },
  })

  const reqs = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Requisiciones</h1>
          <p className="text-sm text-zinc-500">{meta?.total ?? 0} requisiciones</p>
        </div>
        <LinkButton href="/requisiciones/nueva"><Plus size={16} className="mr-2" />Nueva requisición</LinkButton>
      </div>

      <div className="flex gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setEstado(tab.value); setPage(1) }}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              estado === tab.value ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">N°</TableHead>
              <TableHead className="font-semibold text-zinc-600">Solicitante</TableHead>
              <TableHead className="font-semibold text-zinc-600">OT</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Items</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Total estimado</TableHead>
              <TableHead className="font-semibold text-zinc-600">Fecha</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : reqs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={ShoppingCart} title="Sin requisiciones" />
                </TableCell>
              </TableRow>
            ) : (
              reqs.map((r) => (
                <TableRow key={r.id} className="hover:bg-zinc-50">
                  <TableCell className="font-mono text-xs text-zinc-500">{r.numero}</TableCell>
                  <TableCell className="text-sm text-zinc-700">{r.solicitanteNombre}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{r.otNumero ?? '—'}</TableCell>
                  <TableCell className="text-right text-sm text-zinc-600">{r.detalles.length}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(r.totalEstimado)}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{formatDate(r.createdAt)}</TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ESTADO_STYLES[r.estado])}>
                      {r.estado.replace('_', ' ')}
                    </span>
                  </TableCell>
                  <TableCell>
                    {r.estado === 'ENVIADA' && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                          onClick={() => aprobar.mutate(r.id)} disabled={aprobar.isPending}>
                          <CheckCircle size={12} className="mr-1" />Aprobar
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => rechazar.mutate(r.id)} disabled={rechazar.isPending}>
                          <XCircle size={12} className="mr-1" />Rechazar
                        </Button>
                      </div>
                    )}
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
