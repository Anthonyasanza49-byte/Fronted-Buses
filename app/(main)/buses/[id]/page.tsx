'use client'

import { use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { busesApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronLeft, Pencil, AlertTriangle, CheckCircle } from 'lucide-react'
import Link from 'next/link'
import { cn, formatKm, formatDate } from '@/lib/utils'
import type { BusEstado, PrevEstado } from '@/types'

const kmSchema = z.object({
  km: z.number({ message: 'Ingresa el nuevo kilometraje' }).min(1, 'Ingresa el nuevo kilometraje'),
  fecha: z.string().min(1, 'Requerido'),
  notas: z.string().optional(),
})
type KmForm = z.infer<typeof kmSchema>

const ESTADO_STYLES: Record<BusEstado, string> = {
  ACTIVO:            'bg-emerald-50 text-emerald-700',
  INACTIVO:          'bg-zinc-100 text-zinc-600',
  EN_MANTENIMIENTO:  'bg-orange-50 text-orange-700',
  BAJA:              'bg-red-50 text-red-700',
}

const PREV_STYLES: Record<PrevEstado, string> = {
  PENDIENTE:   'bg-zinc-100 text-zinc-600',
  PROXIMO:     'bg-orange-100 text-orange-700',
  VENCIDO:     'bg-red-100 text-red-700',
  COMPLETADO:  'bg-emerald-100 text-emerald-700',
}

export default function BusDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const qc = useQueryClient()

  const { data: bus, isLoading } = useQuery({
    queryKey: ['bus', id],
    queryFn: () => busesApi.get(id),
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<KmForm>({
    resolver: zodResolver(kmSchema),
    defaultValues: { fecha: new Date().toISOString().split('T')[0] },
  })

  const addKm = useMutation({
    mutationFn: (data: KmForm) => busesApi.addKm(id, data),
    onSuccess: ({ lectura, alertasDisparadas }) => {
      toast.success(`Km ${lectura.km.toLocaleString('es-CO')} registrado`)
      // Show toast per alert fired
      alertasDisparadas?.forEach((a) => {
        if (a.estado === 'VENCIDO') {
          toast.error(`⚠️ ${a.planNombre} — VENCIDO para ${a.busCodigo}`, { duration: 8000 })
        } else {
          toast.warning(`🔔 ${a.planNombre} — faltan ${formatKm(a.kmRestante)}`, { duration: 6000 })
        }
      })
      qc.invalidateQueries({ queryKey: ['bus', id] })
      qc.invalidateQueries({ queryKey: ['alertas-preventivo'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
      reset({ fecha: new Date().toISOString().split('T')[0], km: undefined as unknown as number })
    },
  })

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    )
  }

  if (!bus) return <p className="text-zinc-500 text-sm">Bus no encontrado.</p>

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/buses" className="text-zinc-400 hover:text-zinc-600 transition-colors">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900">{bus.codigo}</h1>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', ESTADO_STYLES[bus.estado])}>
                {bus.estado.replace('_', ' ')}
              </span>
            </div>
            <p className="text-sm text-zinc-500">{bus.marca} {bus.modelo} — {bus.placa}</p>
          </div>
        </div>
        <LinkButton href={`/buses/${id}/editar`} variant="outline" size="sm">
          <Pencil size={14} className="mr-2" />Editar
        </LinkButton>
      </div>

      {/* Info + KM side by side */}
      <div className="grid grid-cols-2 gap-5">
        {/* Info card */}
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700">Datos del vehículo</h3>
          <dl className="space-y-2 text-sm">
            {[
              ['Año', bus.anio],
              ['Tipo', bus.tipo.replace('_', ' ')],
              ['Km actual', formatKm(bus.kmActual)],
              ['Km último mant.', bus.kmUltimoMant ? formatKm(bus.kmUltimoMant) : '—'],
              ['Prom. km/día', bus.promedioKmDia ? `${bus.promedioKmDia} km` : '—'],
              ['Días trabajo/sem.', bus.diasTrabSemana],
              ['Crítico', bus.critico ? 'Sí' : 'No'],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between">
                <dt className="text-zinc-400">{k}</dt>
                <dd className="font-medium text-zinc-700">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Register km */}
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-700">Registrar kilometraje</h3>
          <form onSubmit={handleSubmit((d) => addKm.mutate(d))} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Nuevo km (actual: {formatKm(bus.kmActual)})</Label>
              <Input type="number" placeholder={String(bus.kmActual + 100)} {...register('km', { valueAsNumber: true })} />
              {errors.km && <p className="text-xs text-red-500">{errors.km.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Fecha de lectura</Label>
              <Input type="date" {...register('fecha')} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Notas (opcional)</Label>
              <Input placeholder="Ej: lectura en taller" {...register('notas')} />
            </div>
            <Button type="submit" className="w-full" size="sm" disabled={addKm.isPending}>
              Registrar km
            </Button>
          </form>

          {/* Recent readings */}
          {bus.lecturas && bus.lecturas.length > 0 && (
            <div className="mt-3 pt-3 border-t border-zinc-50">
              <p className="text-xs font-medium text-zinc-500 mb-2">Últimas lecturas</p>
              <div className="space-y-1">
                {bus.lecturas.slice(0, 3).map((l) => (
                  <div key={l.id} className="flex justify-between text-xs">
                    <span className="text-zinc-400">{formatDate(l.fecha)}</span>
                    <span className="font-mono text-zinc-700">{formatKm(l.km)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Planes preventivos */}
      {bus.planes && bus.planes.length > 0 && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-700">Planes de mantenimiento preventivo</h3>
            <LinkButton href={`/buses/${id}/editar`} variant="outline" size="sm">Gestionar planes</LinkButton>
          </div>
          <div className="space-y-2">
            {bus.planes.map((plan) => {
              const kmRestante = plan.kmProximoMant - bus.kmActual
              return (
                <div key={plan.id} className="flex items-center gap-3 py-2 border-b border-zinc-50 last:border-0">
                  {plan.estado === 'VENCIDO' ? (
                    <AlertTriangle size={15} className="text-red-500 flex-shrink-0" />
                  ) : plan.estado === 'PROXIMO' ? (
                    <AlertTriangle size={15} className="text-orange-500 flex-shrink-0" />
                  ) : (
                    <CheckCircle size={15} className="text-emerald-500 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-medium text-zinc-800">{plan.nombre}</p>
                    <p className="text-xs text-zinc-400">
                      Próximo: {formatKm(plan.kmProximoMant)}
                      {kmRestante > 0 ? ` — faltan ${formatKm(kmRestante)}` : ` — vencido hace ${formatKm(Math.abs(kmRestante))}`}
                    </p>
                  </div>
                  <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full', PREV_STYLES[plan.estado])}>
                    {plan.estado}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
