'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { preventivoApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Calendar, Plus, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { cn, formatKm } from '@/lib/utils'
import type { PrevEstado } from '@/types'

const ESTADO_STYLES: Record<PrevEstado, string> = {
  PENDIENTE:  'bg-zinc-100 text-zinc-600',
  PROXIMO:    'bg-orange-100 text-orange-700',
  VENCIDO:    'bg-red-100 text-red-700',
  COMPLETADO: 'bg-emerald-100 text-emerald-700',
}

const FILTER_TABS: { label: string; value: string }[] = [
  { label: 'Todos', value: '' },
  { label: 'Próximos', value: 'PROXIMO' },
  { label: 'Vencidos', value: 'VENCIDO' },
  { label: 'Pendientes', value: 'PENDIENTE' },
  { label: 'Completados', value: 'COMPLETADO' },
]

export default function PreventivoPage() {
  const [estado, setEstado] = useState('')
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['preventivo', { estado, page }],
    queryFn: () => preventivoApi.list({ estado: estado || undefined, page, limit: 25 }),
  })

  const planes = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Mantenimiento preventivo</h1>
          <p className="text-sm text-zinc-500">{meta?.total ?? 0} planes registrados</p>
        </div>
        <LinkButton href="/mantenimiento/preventivo/nuevo"><Plus size={16} className="mr-2" />Nuevo plan</LinkButton>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {FILTER_TABS.map((tab) => (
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

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Bus</TableHead>
              <TableHead className="font-semibold text-zinc-600">Plan</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Km actual</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Próximo km</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Km restantes</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : planes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState icon={Calendar} title="Sin planes preventivos" description="Crea planes desde el formulario de cada bus." />
                </TableCell>
              </TableRow>
            ) : (
              planes.map((p) => (
                <TableRow key={p.id} className={cn('hover:bg-zinc-50 cursor-pointer', p.estado === 'VENCIDO' && 'bg-red-50/30')}>
                  <TableCell>
                    <Link href={`/buses/${p.busId}`} className="font-medium text-zinc-900 hover:text-blue-600">
                      {p.bus.codigo}
                    </Link>
                  </TableCell>
                  <TableCell className="text-zinc-600">{p.nombre}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-zinc-600">{formatKm(p.bus.kmActual)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-zinc-700">{formatKm(p.kmProximoMant)}</TableCell>
                  <TableCell className={cn(
                    'text-right font-mono text-sm font-semibold',
                    p.estado === 'VENCIDO' ? 'text-red-600' : p.estado === 'PROXIMO' ? 'text-orange-600' : 'text-zinc-700'
                  )}>
                    {p.kmRestante < 0 ? `-${formatKm(Math.abs(p.kmRestante))}` : formatKm(p.kmRestante)}
                  </TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ESTADO_STYLES[p.estado])}>
                      {p.estado}
                    </span>
                  </TableCell>
                  <TableCell>
                    <LinkButton href={`/mantenimiento/preventivo/${p.id}`} variant="outline" size="sm" className="h-7 text-xs">Ver</LinkButton>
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
