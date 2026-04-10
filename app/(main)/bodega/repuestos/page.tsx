'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { bodegaApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Package, Plus, Search, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export default function RepuestosPage() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [bajoStock, setBajoStock] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['repuestos', { q, page, bajoStock }],
    queryFn: () => bodegaApi.repuestos.list({ q, page, limit: 25, bajoStock: bajoStock || undefined }),
  })

  const repuestos = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/bodega" className="text-zinc-400 hover:text-zinc-600">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Catálogo de repuestos</h1>
            <p className="text-sm text-zinc-500">{meta?.total ?? 0} repuestos registrados</p>
          </div>
        </div>
        <LinkButton href="/bodega/repuestos/nuevo"><Plus size={16} className="mr-2" />Nuevo repuesto</LinkButton>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input placeholder="Buscar por código o nombre..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} className="pl-9" />
        </div>
        <Button
          variant={bajoStock ? 'default' : 'outline'}
          size="sm"
          onClick={() => setBajoStock((b) => !b)}
        >
          <AlertTriangle size={14} className="mr-2" />Stock crítico
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Código</TableHead>
              <TableHead className="font-semibold text-zinc-600">Nombre</TableHead>
              <TableHead className="font-semibold text-zinc-600">Familia</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Stock actual</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Stock mínimo</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Precio unit.</TableHead>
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
            ) : repuestos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState icon={Package} title="Sin repuestos" description="Agrega repuestos al catálogo." action={<LinkButton href="/bodega/repuestos/nuevo" size="sm"><Plus size={14} className="mr-1" />Nuevo</LinkButton>} />
                </TableCell>
              </TableRow>
            ) : (
              repuestos.map((r) => (
                <TableRow key={r.id} className={cn('hover:bg-zinc-50', r.stockActual < r.stockMinimo && 'bg-red-50/30')}>
                  <TableCell className="font-mono text-sm text-zinc-700">{r.codigo}</TableCell>
                  <TableCell className="font-medium text-zinc-900">
                    {r.nombre}
                    {r.critico && <span className="ml-2 text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full">Crítico</span>}
                  </TableCell>
                  <TableCell className="text-zinc-500 text-sm">{r.subfamiliaNombre ?? r.familiaNombre ?? '—'}</TableCell>
                  <TableCell className={cn('text-right font-mono text-sm', r.stockActual < r.stockMinimo ? 'text-red-600 font-bold' : 'text-zinc-700')}>
                    {r.stockActual} {r.unidad}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm text-zinc-500">{r.stockMinimo}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-zinc-700">
                    ${r.precioUnitario.toLocaleString('es-CO')}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.pages > 1 && (
        <div className="flex items-center justify-between text-sm text-zinc-500">
          <p>Página {meta.page} de {meta.pages}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={14} /></Button>
            <Button variant="outline" size="sm" disabled={page >= meta.pages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={14} /></Button>
          </div>
        </div>
      )}
    </div>
  )
}
