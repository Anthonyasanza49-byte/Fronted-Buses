'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { otApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ClipboardList, Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import type { OTEstado, OTPrioridad } from '@/types'

const ESTADO_STYLES: Record<OTEstado, string> = {
  ABIERTA:    'bg-blue-100 text-blue-700',
  EN_PROCESO: 'bg-orange-100 text-orange-700',
  PAUSADA:    'bg-yellow-100 text-yellow-700',
  CERRADA:    'bg-emerald-100 text-emerald-700',
  ANULADA:    'bg-zinc-100 text-zinc-500',
}

const PRIORIDAD_STYLES: Record<OTPrioridad, string> = {
  BAJA:    'text-zinc-400',
  NORMAL:  'text-blue-500',
  ALTA:    'text-orange-500',
  URGENTE: 'text-red-500 font-bold',
}

const ESTADO_TABS = [
  { label: 'Todas', value: '' },
  { label: 'Abiertas', value: 'ABIERTA' },
  { label: 'En proceso', value: 'EN_PROCESO' },
  { label: 'Cerradas', value: 'CERRADA' },
]

export default function OTsPage() {
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['ots', { q, estado, page }],
    queryFn: () => otApi.list({ estado: estado || undefined, page, limit: 20 }),
  })

  const ots = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Órdenes de trabajo</h1>
          <p className="text-sm text-zinc-500">{meta?.total ?? 0} órdenes</p>
        </div>
        <LinkButton href="/mantenimiento/ordenes-trabajo/nuevo"><Plus size={16} className="mr-2" />Nueva OT</LinkButton>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input placeholder="Buscar..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} className="pl-9" />
        </div>
        <div className="flex gap-2">
          {ESTADO_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => { setEstado(tab.value); setPage(1) }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                estado === tab.value
                  ? 'bg-zinc-900 text-white'
                  : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-50'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">N°</TableHead>
              <TableHead className="font-semibold text-zinc-600">Bus</TableHead>
              <TableHead className="font-semibold text-zinc-600">Título</TableHead>
              <TableHead className="font-semibold text-zinc-600">Tipo</TableHead>
              <TableHead className="font-semibold text-zinc-600">Prioridad</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Costo</TableHead>
              <TableHead className="font-semibold text-zinc-600">Fecha</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : ots.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={ClipboardList} title="Sin órdenes de trabajo" action={<LinkButton href="/mantenimiento/ordenes-trabajo/nuevo" size="sm"><Plus size={14} className="mr-1" />Nueva OT</LinkButton>} />
                </TableCell>
              </TableRow>
            ) : (
              ots.map((ot) => (
                <TableRow key={ot.id} className="hover:bg-zinc-50 cursor-pointer" onClick={() => { window.location.href = `/mantenimiento/ordenes-trabajo/${ot.id}` }}>
                  <TableCell className="font-mono text-xs text-zinc-500">{ot.numero}</TableCell>
                  <TableCell className="font-medium text-zinc-800">{ot.bus.codigo}</TableCell>
                  <TableCell className="text-zinc-700 max-w-[200px] truncate">{ot.titulo}</TableCell>
                  <TableCell>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', ot.tipo === 'CORRECTIVO' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600')}>
                      {ot.tipo}
                    </span>
                  </TableCell>
                  <TableCell className={cn('text-xs font-semibold', PRIORIDAD_STYLES[ot.prioridad])}>{ot.prioridad}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(ot.costoTotal)}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{formatDate(ot.fechaAbierta)}</TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ESTADO_STYLES[ot.estado])}>
                      {ot.estado.replace('_', ' ')}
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
