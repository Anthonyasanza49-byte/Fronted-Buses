'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { neumaticosApi, busesApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Circle, Plus, Search, ChevronLeft, ChevronRight, LayoutGrid, List } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Neumatico, NeumaticoEstado } from '@/types'
import { toast } from 'sonner'

// ── Tire wear indicator component ─────────────────────────────────────────────
function TireWearIndicator({ desgaste }: { desgaste: number }) {
  const maxMm = 16
  const pct = Math.min(100, (desgaste / maxMm) * 100)
  const color = desgaste <= 4 ? '#ef4444' : desgaste <= 8 ? '#f59e0b' : '#10b981'

  return (
    <div className="flex items-center gap-2">
      <div className="relative w-6 h-10 rounded-sm border border-zinc-200 bg-zinc-100 overflow-hidden">
        <div
          className="absolute bottom-0 left-0 right-0 transition-all"
          style={{ height: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <div>
        <p className="text-xs font-mono font-bold" style={{ color }}>{desgaste}mm</p>
        <p className="text-[10px] text-zinc-400">{Math.round(pct)}%</p>
      </div>
    </div>
  )
}

// ── Vehicle tire layout (simplified) ─────────────────────────────────────────
const POSITIONS_ALIMENTADOR = ['FL', 'FR', 'RL', 'RR']
const POSITIONS_ARTICULADO  = ['FL', 'FR', 'MRL', 'MRR', 'RRL', 'RRR']

function VehicleLayout({ busId, neumaticos }: { busId: string; neumaticos: Neumatico[] }) {
  const byPos: Record<string, Neumatico | undefined> = {}
  neumaticos.forEach((n) => { if (n.posicion) byPos[n.posicion] = n })

  const positions = POSITIONS_ARTICULADO

  return (
    <div className="grid grid-cols-2 gap-2 max-w-xs">
      {positions.map((pos) => {
        const n = byPos[pos]
        const color = !n ? '#e4e4e7' : n.desgaste <= 4 ? '#ef4444' : n.desgaste <= 8 ? '#f59e0b' : '#10b981'
        return (
          <div key={pos} className="flex flex-col items-center gap-1">
            <div
              className="w-8 h-14 rounded border-2 flex items-center justify-center text-[9px] font-bold text-white"
              style={{ backgroundColor: color, borderColor: color }}
              title={n ? `${n.serie} — ${n.desgaste}mm` : 'Vacío'}
            >
              {pos}
            </div>
            <p className="text-[9px] text-zinc-400">{n ? `${n.desgaste}mm` : '—'}</p>
          </div>
        )
      })}
    </div>
  )
}

const ESTADO_STYLES: Record<NeumaticoEstado, string> = {
  NUEVO:        'bg-blue-100 text-blue-700',
  INSTALADO:    'bg-emerald-100 text-emerald-700',
  REENCAUCHADO: 'bg-orange-100 text-orange-700',
  DESECHADO:    'bg-zinc-100 text-zinc-500',
}

export default function NeumaticosPage() {
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState<string>('')
  const [page, setPage] = useState(1)
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null)

  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['neumaticos', { q, estado, page }],
    queryFn: () => neumaticosApi.list({ q, estado: estado || undefined, page, limit: 25 }),
  })

  const { data: buses } = useQuery({
    queryKey: ['buses-list'],
    queryFn: () => busesApi.list({ limit: 100 }),
  })

  const { data: neumaticosDelBus } = useQuery({
    queryKey: ['neumaticos-bus', selectedBusId],
    queryFn: () => neumaticosApi.porBus(selectedBusId!),
    enabled: !!selectedBusId,
  })

  const neumaticos = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Gestión de neumáticos</h1>
          <p className="text-sm text-zinc-500">{meta?.total ?? 0} neumáticos registrados</p>
        </div>
        <div className="flex gap-2">
          {/* View toggle */}
          <div className="flex border border-zinc-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView('list')}
              className={cn('p-2 transition-colors', view === 'list' ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-500 hover:bg-zinc-50')}
            >
              <List size={14} />
            </button>
            <button
              onClick={() => setView('grid')}
              className={cn('p-2 transition-colors', view === 'grid' ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-500 hover:bg-zinc-50')}
            >
              <LayoutGrid size={14} />
            </button>
          </div>
          <Button><Plus size={16} className="mr-2" />Registrar neumático</Button>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input placeholder="Serie, marca..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} className="pl-9" />
        </div>
        <Select value={estado} onValueChange={(v) => { setEstado(v === '_all' ? '' : v); setPage(1) }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Todos</SelectItem>
            <SelectItem value="NUEVO">Nuevo</SelectItem>
            <SelectItem value="INSTALADO">Instalado</SelectItem>
            <SelectItem value="REENCAUCHADO">Reencauchado</SelectItem>
            <SelectItem value="DESECHADO">Desechado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid view: bus layout */}
      {view === 'grid' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Bus selector */}
          <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-zinc-700 mb-3">Seleccionar unidad</h3>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {(buses?.data ?? []).map((bus) => (
                <button
                  key={bus.id}
                  onClick={() => setSelectedBusId(bus.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors',
                    selectedBusId === bus.id ? 'bg-zinc-900 text-white' : 'hover:bg-zinc-50 text-zinc-700'
                  )}
                >
                  <span className="font-medium">{bus.codigo}</span>
                  <span className="ml-2 text-xs opacity-60">{bus.marca} {bus.modelo}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tire layout */}
          {selectedBusId && (
            <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
              <h3 className="text-sm font-semibold text-zinc-700 mb-4">
                Distribución de neumáticos
              </h3>
              <VehicleLayout busId={selectedBusId} neumaticos={neumaticosDelBus ?? []} />

              {/* Legend */}
              <div className="mt-4 flex gap-4 text-xs text-zinc-500">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-emerald-500" />&gt;8mm OK</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-amber-500" />4–8mm Revisión</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-red-500" />&lt;4mm Crítico</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-zinc-200" />Vacío</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* List view */}
      {view === 'list' && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-zinc-50">
                <TableHead className="font-semibold text-zinc-600">Serie</TableHead>
                <TableHead className="font-semibold text-zinc-600">Marca / Modelo</TableHead>
                <TableHead className="font-semibold text-zinc-600">Dimensiones</TableHead>
                <TableHead className="font-semibold text-zinc-600">Desgaste</TableHead>
                <TableHead className="font-semibold text-zinc-600 text-right">Km totales</TableHead>
                <TableHead className="font-semibold text-zinc-600">Bus / Posición</TableHead>
                <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
                ))
              ) : neumaticos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState icon={Circle} title="Sin neumáticos registrados" description="Registra neumáticos para hacer seguimiento de su ciclo de vida." />
                  </TableCell>
                </TableRow>
              ) : (
                neumaticos.map((n) => (
                  <TableRow key={n.id} className={cn('hover:bg-zinc-50', n.desgaste <= 4 && 'bg-red-50/30')}>
                    <TableCell className="font-mono text-sm text-zinc-700">{n.serie}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-zinc-800">{n.marca}</p>
                      <p className="text-xs text-zinc-400">{n.modelo}</p>
                    </TableCell>
                    <TableCell className="text-sm text-zinc-600 font-mono">{n.dimensiones}</TableCell>
                    <TableCell><TireWearIndicator desgaste={n.desgaste} /></TableCell>
                    <TableCell className="text-right font-mono text-sm text-zinc-600">
                      {n.kmTotales.toLocaleString('es-CO')}
                    </TableCell>
                    <TableCell className="text-sm">
                      {n.bus ? (
                        <div>
                          <p className="font-medium text-zinc-800">{n.bus.codigo}</p>
                          <p className="text-xs text-zinc-400">Pos: {n.posicion}</p>
                        </div>
                      ) : <span className="text-zinc-400">—</span>}
                    </TableCell>
                    <TableCell>
                      <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ESTADO_STYLES[n.estado])}>
                        {n.estado}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {view === 'list' && meta && meta.pages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></Button>
          <span className="text-sm text-zinc-500">{page} / {meta.pages}</span>
          <Button variant="outline" size="sm" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></Button>
        </div>
      )}
    </div>
  )
}
