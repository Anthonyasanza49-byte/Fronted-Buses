'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { preventivoApi, busesApi, maestrosApi } from '@/lib/api-client'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { ChevronLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'

const schema = z.object({
  busId: z.string().min(1, 'Selecciona un bus'),
  actividadId: z.string().optional(),
  nombre: z.string().min(1, 'Requerido'),
  kmProximoMant: z.number({ message: 'Requerido' }).min(0, 'Requerido'),
  alertaKm: z.number().min(0),
  alertaDias: z.number().min(0),
})
type FormData = z.infer<typeof schema>

export default function NuevoPreventivoPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data: buses } = useQuery({ queryKey: ['buses-list'], queryFn: () => busesApi.list({ limit: 200 }) })
  const { data: actividades = [] } = useQuery({ queryKey: ['actividades'], queryFn: maestrosApi.actividades.list })

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { alertaKm: 500, alertaDias: 7 },
  })

  const mutation = useMutation({
    mutationFn: preventivoApi.create,
    onSuccess: () => {
      toast.success('Plan creado correctamente')
      qc.invalidateQueries({ queryKey: ['preventivo'] })
      router.push('/mantenimiento/preventivo')
    },
  })

  const selectedBusId = watch('busId')
  const selectedBus = buses?.data.find((b) => b.id === selectedBusId)

  function handleActividadChange(id: string) {
    setValue('actividadId', id)
    const act = actividades.find((a) => a.id === id)
    if (act) {
      setValue('nombre', act.nombre)
      if (act.intervaloKm && selectedBus) {
        setValue('kmProximoMant', selectedBus.kmActual + act.intervaloKm)
      }
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/mantenimiento/preventivo" className="text-zinc-400 hover:text-zinc-600"><ChevronLeft size={20} /></Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nuevo plan preventivo</h1>
          <p className="text-sm text-zinc-500">Crea un plan de mantenimiento para un bus</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <div className="space-y-1.5">
          <Label>Bus</Label>
          <Select onValueChange={(v) => setValue('busId', v)}>
            <SelectTrigger><SelectValue placeholder="Seleccionar bus..." /></SelectTrigger>
            <SelectContent>
              {(buses?.data ?? []).map((b) => (
                <SelectItem key={b.id} value={b.id}>{b.codigo} — {b.nombre} (km {b.kmActual.toLocaleString('es-CO')})</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.busId && <p className="text-xs text-red-500">{errors.busId.message}</p>}
        </div>

        {actividades.length > 0 && (
          <div className="space-y-1.5">
            <Label>Actividad (catálogo)</Label>
            <Select onValueChange={handleActividadChange}>
              <SelectTrigger><SelectValue placeholder="Seleccionar actividad..." /></SelectTrigger>
              <SelectContent>
                {actividades.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.nombre}{a.intervaloKm ? ` — c/${a.intervaloKm.toLocaleString('es-CO')} km` : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Nombre del plan</Label>
          <Input placeholder="Ej: Cambio de aceite" {...register('nombre')} />
          {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Próximo mantenimiento (km)</Label>
          <Input type="number" {...register('kmProximoMant', { valueAsNumber: true })} />
          {errors.kmProximoMant && <p className="text-xs text-red-500">{errors.kmProximoMant.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">Alerta anticipada (km)</Label>
            <Input type="number" {...register('alertaKm', { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">Alerta anticipada (días)</Label>
            <Input type="number" {...register('alertaDias', { valueAsNumber: true })} />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Guardando...</> : 'Guardar plan'}
          </Button>
        </div>
      </form>
    </div>
  )
}
