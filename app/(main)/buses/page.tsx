'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { busesApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Bus, Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { BusEstado } from '@/types'

const ESTADO_STYLES: Record<BusEstado, string> = {
  ACTIVO:            'bg-emerald-50 text-emerald-700 border-emerald-200',
  INACTIVO:          'bg-zinc-100   text-zinc-600   border-zinc-200',
  EN_MANTENIMIENTO:  'bg-orange-50  text-orange-700 border-orange-200',
  BAJA:              'bg-red-50     text-red-700    border-red-200',
}

const ESTADO_LABEL: Record<BusEstado, string> = {
  ACTIVO:           'Activo',
  INACTIVO:         'Inactivo',
  EN_MANTENIMIENTO: 'En mantenimiento',
  BAJA:             'Baja',
}

export default function BusesPage() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const limit = 20

  const { data, isLoading } = useQuery({
    queryKey: ['buses', { q, page }],
    queryFn: () => busesApi.list({ q, page, limit }),
  })

  const buses = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Flota de buses</h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            {meta ? `${meta.total} unidades registradas` : ''}
          </p>
        </div>
        <LinkButton href="/buses/nuevo"><Plus size={16} className="mr-2" />
            Nuevo bus</LinkButton>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input
          placeholder="Buscar por código, placa, modelo..."
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1) }}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Código</TableHead>
              <TableHead className="font-semibold text-zinc-600">Placa</TableHead>
              <TableHead className="font-semibold text-zinc-600">Marca / Modelo</TableHead>
              <TableHead className="font-semibold text-zinc-600">Tipo</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Km actual</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : buses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState
                    icon={Bus}
                    title="Sin buses registrados"
                    description="Agrega tu primer bus para comenzar a gestionar la flota."
                    action={
                      <LinkButton href="/buses/nuevo" size="sm"><Plus size={14} className="mr-1" />Nuevo bus</LinkButton>
                    }
                  />
                </TableCell>
              </TableRow>
            ) : (
              buses.map((bus) => (
                <TableRow
                  key={bus.id}
                  className="hover:bg-zinc-50 cursor-pointer"
                  onClick={() => { window.location.href = `/buses/${bus.id}` }}
                >
                  <TableCell className="font-medium text-zinc-900">{bus.codigo}</TableCell>
                  <TableCell className="text-zinc-600">{bus.placa}</TableCell>
                  <TableCell className="text-zinc-600">{bus.marca} {bus.modelo}</TableCell>
                  <TableCell className="text-zinc-600 text-xs">{bus.tipo.replace('_', ' ')}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-zinc-700">
                    {bus.kmActual.toLocaleString('es-CO')}
                  </TableCell>
                  <TableCell>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full border font-medium', ESTADO_STYLES[bus.estado])}>
                      {ESTADO_LABEL[bus.estado]}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {meta && meta.pages > 1 && (
        <div className="flex items-center justify-between text-sm text-zinc-500">
          <p>Página {meta.page} de {meta.pages} — {meta.total} resultados</p>
          <div className="flex gap-2">
            <Button
              variant="outline" size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={14} />
            </Button>
            <Button
              variant="outline" size="sm"
              disabled={page >= meta.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
