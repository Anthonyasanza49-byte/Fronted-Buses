'use client'

import { useQuery } from '@tanstack/react-query'
import { correctivoApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Wrench, Plus } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

export default function CorrectivoPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['correctivo'],
    queryFn: () => correctivoApi.list({ limit: 25 }),
  })

  const items = data?.data ?? []

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Mantenimiento correctivo</h1>
          <p className="text-sm text-zinc-500">Registro de averías e ingresos a taller</p>
        </div>
        <LinkButton href="/mantenimiento/correctivo/nuevo"><Plus size={16} className="mr-2" />Registrar avería</LinkButton>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Bus</TableHead>
              <TableHead className="font-semibold text-zinc-600">Descripción</TableHead>
              <TableHead className="font-semibold text-zinc-600">Fecha ingreso</TableHead>
              <TableHead className="font-semibold text-zinc-600">Fecha salida</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 5 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <EmptyState icon={Wrench} title="Sin registros correctivos" />
                </TableCell>
              </TableRow>
            ) : (
              items.map((c) => (
                <TableRow key={c.id} className="hover:bg-zinc-50">
                  <TableCell className="font-medium text-zinc-800">{c.bus.codigo}</TableCell>
                  <TableCell className="text-zinc-600 max-w-xs truncate">{c.descripcion}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{formatDate(c.fechaIngreso)}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{c.fechaSalida ? formatDate(c.fechaSalida) : <span className="text-orange-500">En taller</span>}</TableCell>
                  <TableCell>
                    <span className={c.fechaSalida ? 'text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full' : 'text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full'}>
                      {c.fechaSalida ? 'Cerrado' : 'Abierto'}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
