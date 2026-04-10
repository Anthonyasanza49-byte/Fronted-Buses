'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { bodegaApi } from '@/lib/api-client'
import { StatCard } from '@/components/ui/stat-card'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Package, AlertTriangle, ArrowLeftRight, Plus } from 'lucide-react'

export default function BodegaPage() {
  const { data: criticos = [] } = useQuery({
    queryKey: ['bodega-bajo-stock'],
    queryFn: bodegaApi.bajoStock,
  })

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Bodega</h1>
        <p className="text-sm text-zinc-500 mt-0.5">Gestión de inventario de repuestos</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Stock crítico"
          value={criticos.length}
          icon={AlertTriangle}
          variant={criticos.length > 0 ? 'danger' : 'success'}
          description="Repuestos bajo mínimo"
        />
      </div>

      {criticos.length > 0 && (
        <div className="bg-red-50 rounded-xl border border-red-100 p-5">
          <h3 className="text-sm font-semibold text-red-800 mb-3 flex items-center gap-2">
            <AlertTriangle size={15} /> Repuestos con stock crítico
          </h3>
          <div className="space-y-2">
            {criticos.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-sm">
                <span className="text-red-700 font-medium">{r.codigo} — {r.nombre}</span>
                <span className="text-red-600">{r.stockActual} / mín {r.stockMinimo}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Link href="/bodega/repuestos" className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 hover:border-blue-200 hover:shadow-md transition-all group">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
              <Package size={20} className="text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-zinc-800">Catálogo de repuestos</p>
              <p className="text-xs text-zinc-400">Ver y gestionar repuestos</p>
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full">Ver catálogo</Button>
        </Link>

        <Link href="/bodega/movimientos" className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 hover:border-blue-200 hover:shadow-md transition-all group">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
              <ArrowLeftRight size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="font-semibold text-zinc-800">Movimientos</p>
              <p className="text-xs text-zinc-400">Entradas, salidas y ajustes</p>
            </div>
          </div>
          <Button size="sm" variant="outline" className="w-full">Ver movimientos</Button>
        </Link>
      </div>
    </div>
  )
}
