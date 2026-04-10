'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { bodegaApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { ArrowLeftRight, Plus, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { cn, formatDate } from '@/lib/utils'
import type { MovimientoTipo } from '@/types'

const TIPO_CONFIG: Record<MovimientoTipo, { label: string; color: string; icon: typeof TrendingUp }> = {
  ENTRADA:          { label: 'Entrada',     color: 'bg-emerald-100 text-emerald-700', icon: TrendingUp },
  SALIDA:           { label: 'Salida',      color: 'bg-red-100 text-red-700',         icon: TrendingDown },
  AJUSTE_POSITIVO:  { label: 'Ajuste +',    color: 'bg-blue-100 text-blue-700',        icon: TrendingUp },
  AJUSTE_NEGATIVO:  { label: 'Ajuste −',    color: 'bg-orange-100 text-orange-700',    icon: TrendingDown },
  TRANSFERENCIA:    { label: 'Transferencia',color: 'bg-zinc-100 text-zinc-700',       icon: RefreshCw },
}

export default function MovimientosPage() {
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ['movimientos', page],
    queryFn: () => bodegaApi.movimientos.list({ page, limit: 30 }),
  })

  const movimientos = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/bodega" className="text-zinc-400 hover:text-zinc-600"><ChevronLeft size={20} /></Link>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Movimientos de bodega</h1>
            <p className="text-sm text-zinc-500">Historial de entradas, salidas y ajustes</p>
          </div>
        </div>
        <LinkButton href="/bodega/movimientos/nuevo"><Plus size={16} className="mr-2" />Registrar movimiento</LinkButton>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Fecha</TableHead>
              <TableHead className="font-semibold text-zinc-600">Tipo</TableHead>
              <TableHead className="font-semibold text-zinc-600">Repuesto</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Cantidad</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Stock antes</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Stock después</TableHead>
              <TableHead className="font-semibold text-zinc-600">OT</TableHead>
              <TableHead className="font-semibold text-zinc-600">Usuario</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : movimientos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState icon={ArrowLeftRight} title="Sin movimientos" description="Los movimientos de stock aparecerán aquí." />
                </TableCell>
              </TableRow>
            ) : (
              movimientos.map((m) => {
                const cfg = TIPO_CONFIG[m.tipo]
                return (
                  <TableRow key={m.id} className="hover:bg-zinc-50">
                    <TableCell className="text-sm text-zinc-500">{formatDate(m.createdAt)}</TableCell>
                    <TableCell>
                      <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full', cfg.color)}>
                        {cfg.label}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-zinc-800">{m.repuesto.nombre}</p>
                      <p className="text-xs text-zinc-400">{m.repuesto.codigo}</p>
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-zinc-700">{m.cantidad}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-zinc-500">{m.stockAntes}</TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold text-zinc-800">{m.stockDespues}</TableCell>
                    <TableCell className="text-sm text-zinc-500">{m.otNumero ?? '—'}</TableCell>
                    <TableCell className="text-sm text-zinc-500">{m.usuarioNombre}</TableCell>
                  </TableRow>
                )
              })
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
