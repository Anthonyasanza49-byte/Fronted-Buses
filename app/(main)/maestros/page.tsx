'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { maestrosApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Settings, Truck, Activity, Package, Plus, Check } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

type Tab = 'proveedores' | 'actividades' | 'familias'

const TABS: { id: Tab; label: string; icon: typeof Settings }[] = [
  { id: 'proveedores', label: 'Proveedores', icon: Truck },
  { id: 'actividades', label: 'Actividades de mantenimiento', icon: Activity },
  { id: 'familias',   label: 'Familias de repuestos', icon: Package },
]

export default function MaestrosPage() {
  const [tab, setTab] = useState<Tab>('proveedores')
  const [showForm, setShowForm] = useState(false)
  const qc = useQueryClient()

  const { data: proveedores = [], isLoading: loadingProv } = useQuery({
    queryKey: ['proveedores'],
    queryFn: maestrosApi.proveedores.list,
    enabled: tab === 'proveedores',
  })

  const { data: actividades = [], isLoading: loadingAct } = useQuery({
    queryKey: ['actividades'],
    queryFn: maestrosApi.actividades.list,
    enabled: tab === 'actividades',
  })

  const { data: familias = [], isLoading: loadingFam } = useQuery({
    queryKey: ['familias'],
    queryFn: maestrosApi.familias.list,
    enabled: tab === 'familias',
  })

  const createProv = useMutation({
    mutationFn: maestrosApi.proveedores.create,
    onSuccess: () => { toast.success('Proveedor creado'); qc.invalidateQueries({ queryKey: ['proveedores'] }); setShowForm(false) },
  })

  const createAct = useMutation({
    mutationFn: maestrosApi.actividades.create,
    onSuccess: () => { toast.success('Actividad creada'); qc.invalidateQueries({ queryKey: ['actividades'] }); setShowForm(false) },
  })

  const { register, handleSubmit, reset } = useForm<Record<string, string>>()

  function onSubmit(data: Record<string, string>) {
    if (tab === 'proveedores') createProv.mutate(data)
    if (tab === 'actividades') createAct.mutate(data)
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Maestros / Catálogos</h1>
        <p className="text-sm text-zinc-500">Configura los catálogos base del sistema</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-100">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => { setTab(id); setShowForm(false) }}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              tab === id ? 'border-blue-600 text-blue-600' : 'border-transparent text-zinc-500 hover:text-zinc-700'
            )}
          >
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {/* Add form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {tab === 'proveedores' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label>Nombre del proveedor</Label>
                  <Input placeholder="Ej: Distribuidora Norte Ltda." {...register('nombre')} />
                </div>
                <div className="space-y-1.5">
                  <Label>RUT / NIT</Label>
                  <Input placeholder="12.345.678-9" {...register('rut')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input type="email" placeholder="ventas@proveedor.com" {...register('email')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Teléfono</Label>
                  <Input placeholder="+57 300 000 0000" {...register('telefono')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Contacto</Label>
                  <Input placeholder="Nombre del contacto" {...register('contacto')} />
                </div>
              </div>
            )}
            {tab === 'actividades' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-2">
                  <Label>Nombre de la actividad</Label>
                  <Input placeholder="Ej: Cambio de aceite de motor" {...register('nombre')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Intervalo (km)</Label>
                  <Input type="number" placeholder="5000" {...register('intervaloKm')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Intervalo (días)</Label>
                  <Input type="number" placeholder="90" {...register('intervaloDias')} />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={createProv.isPending || createAct.isPending}>
                <Check size={14} className="mr-2" />Guardar
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => { setShowForm(false); reset() }}>
                Cancelar
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Proveedores */}
      {tab === 'proveedores' && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-50">
            <p className="text-sm font-semibold text-zinc-700">Proveedores ({proveedores.length})</p>
            <Button size="sm" variant="outline" onClick={() => setShowForm(true)}><Plus size={14} className="mr-1" />Agregar</Button>
          </div>
          <Table>
            <TableHeader><TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Nombre</TableHead>
              <TableHead className="font-semibold text-zinc-600">RUT</TableHead>
              <TableHead className="font-semibold text-zinc-600">Email</TableHead>
              <TableHead className="font-semibold text-zinc-600">Teléfono</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loadingProv ? Array.from({length:3}).map((_,i) => <TableRow key={i}>{Array.from({length:5}).map((_,j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>) :
              proveedores.map((p) => (
                <TableRow key={p.id} className="hover:bg-zinc-50">
                  <TableCell className="font-medium text-zinc-800">{p.nombre}</TableCell>
                  <TableCell className="text-sm text-zinc-500 font-mono">{p.rut ?? '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{p.email ?? '—'}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{p.telefono ?? '—'}</TableCell>
                  <TableCell><span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', p.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500')}>{p.activo ? 'Activo' : 'Inactivo'}</span></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Actividades */}
      {tab === 'actividades' && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-50">
            <p className="text-sm font-semibold text-zinc-700">Actividades ({actividades.length})</p>
            <Button size="sm" variant="outline" onClick={() => setShowForm(true)}><Plus size={14} className="mr-1" />Agregar</Button>
          </div>
          <Table>
            <TableHeader><TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Nombre</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Intervalo km</TableHead>
              <TableHead className="font-semibold text-zinc-600 text-right">Intervalo días</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loadingAct ? Array.from({length:3}).map((_,i) => <TableRow key={i}>{Array.from({length:3}).map((_,j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>) :
              actividades.map((a) => (
                <TableRow key={a.id} className="hover:bg-zinc-50">
                  <TableCell className="font-medium text-zinc-800">{a.nombre}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{a.intervaloKm ? a.intervaloKm.toLocaleString('es-CO') : '—'}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{a.intervaloDias ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Familias */}
      {tab === 'familias' && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-zinc-50">
            <p className="text-sm font-semibold text-zinc-700">Familias de repuestos ({familias.length})</p>
          </div>
          <Table>
            <TableHeader><TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Familia</TableHead>
              <TableHead className="font-semibold text-zinc-600">Subfamilias</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loadingFam ? Array.from({length:3}).map((_,i) => <TableRow key={i}>{Array.from({length:2}).map((_,j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>) :
              familias.map((f) => (
                <TableRow key={f.id} className="hover:bg-zinc-50">
                  <TableCell className="font-medium text-zinc-800">{f.nombre}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{f.subfamilias.map((s) => s.nombre).join(', ') || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
