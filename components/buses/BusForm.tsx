'use client'

import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery } from '@tanstack/react-query'
import { maestrosApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Plus, Trash2, ChevronDown, ChevronUp, Loader2, Settings } from 'lucide-react'
import { useState } from 'react'
import type { Bus, PlanPreventivoBus } from '@/types'

const planSchema = z.object({
  actividadId: z.string().optional(),
  nombre: z.string().min(1, 'Nombre requerido'),
  intervaloKm: z.number().min(1).optional(),
  intervaloDias: z.number().min(1).optional(),
  kmProximoMant: z.number().min(0, 'Requerido'),
  alertaKm: z.number().min(0),
  alertaDias: z.number().min(0),
})

const schema = z.object({
  codigo: z.string().min(1, 'Requerido'),
  placa: z.string().min(1, 'Requerido'),
  nombre: z.string().min(1, 'Requerido'),
  marca: z.string().min(1, 'Requerido'),
  modelo: z.string().min(1, 'Requerido'),
  anio: z.number().min(1990).max(2030),
  tipo: z.enum(['BUS_2_EJES', 'BUS_3_EJES', 'ARTICULADO', 'ALIMENTADOR']),
  estado: z.enum(['ACTIVO', 'INACTIVO', 'EN_MANTENIMIENTO', 'BAJA']),
  kmActual: z.number().min(0),
  diasTrabSemana: z.number().min(1).max(7),
  critico: z.boolean(),
  planes: z.array(planSchema).optional(),
})

export type BusFormData = z.infer<typeof schema>

interface BusFormProps {
  defaultValues?: Partial<BusFormData>
  existingPlanes?: PlanPreventivoBus[]
  onSubmit: (data: BusFormData) => Promise<void>
  isLoading?: boolean
}

export function BusForm({ defaultValues, existingPlanes, onSubmit, isLoading }: BusFormProps) {
  const [planesOpen, setPlanesOpen] = useState(!!existingPlanes?.length)

  const { data: actividades = [] } = useQuery({
    queryKey: ['maestros-actividades'],
    queryFn: maestrosApi.actividades.list,
    staleTime: 10 * 60 * 1000,
  })

  const { register, handleSubmit, watch, setValue, control, formState: { errors } } = useForm<BusFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      diasTrabSemana: 7,
      estado: 'ACTIVO',
      tipo: 'ALIMENTADOR',
      kmActual: 0,
      critico: false,
      planes: existingPlanes?.map((p) => ({
        actividadId: p.actividadId ?? undefined,
        nombre: p.nombre,
        intervaloKm: p.intervaloKm ?? undefined,
        intervaloDias: p.intervaloDias ?? undefined,
        kmProximoMant: p.kmProximoMant,
        alertaKm: p.alertaKm,
        alertaDias: p.alertaDias,
      })) ?? [],
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'planes' })
  const kmActual = watch('kmActual')

  function addPlan() {
    append({
      nombre: '',
      kmProximoMant: (kmActual ?? 0) + 5000,
      alertaKm: 500,
      alertaDias: 7,
    })
    setPlanesOpen(true)
  }

  function handleActividadChange(index: number, actividadId: string) {
    const act = actividades.find((a) => a.id === actividadId)
    if (!act) return
    setValue(`planes.${index}.actividadId`, actividadId)
    setValue(`planes.${index}.nombre`, act.nombre)
    if (act.intervaloKm) {
      setValue(`planes.${index}.intervaloKm`, act.intervaloKm)
      setValue(`planes.${index}.kmProximoMant`, (kmActual ?? 0) + act.intervaloKm)
    }
    if (act.intervaloDias) {
      setValue(`planes.${index}.intervaloDias`, act.intervaloDias)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {/* Información básica */}
      <section className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-800">Información básica</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Código</Label>
            <Input placeholder="BUS-001" {...register('codigo')} />
            {errors.codigo && <p className="text-xs text-red-500">{errors.codigo.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Placa</Label>
            <Input placeholder="ABC-123" {...register('placa')} />
            {errors.placa && <p className="text-xs text-red-500">{errors.placa.message}</p>}
          </div>
          <div className="space-y-1.5 col-span-2">
            <Label>Nombre / Descripción</Label>
            <Input placeholder="Ej: Bus articulado ruta norte" {...register('nombre')} />
            {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Marca</Label>
            <Input placeholder="Mercedes-Benz" {...register('marca')} />
          </div>
          <div className="space-y-1.5">
            <Label>Modelo</Label>
            <Input placeholder="O-500 UA" {...register('modelo')} />
          </div>
          <div className="space-y-1.5">
            <Label>Año</Label>
            <Input type="number" placeholder="2020" {...register('anio', { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select
              defaultValue={defaultValues?.tipo ?? 'ALIMENTADOR'}
              onValueChange={(v) => setValue('tipo', v as BusFormData['tipo'])}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALIMENTADOR">Alimentador</SelectItem>
                <SelectItem value="ARTICULADO">Articulado</SelectItem>
                <SelectItem value="BUS_2_EJES">Bus 2 ejes</SelectItem>
                <SelectItem value="BUS_3_EJES">Bus 3 ejes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Estado</Label>
            <Select
              defaultValue={defaultValues?.estado ?? 'ACTIVO'}
              onValueChange={(v) => setValue('estado', v as BusFormData['estado'])}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVO">Activo</SelectItem>
                <SelectItem value="INACTIVO">Inactivo</SelectItem>
                <SelectItem value="EN_MANTENIMIENTO">En mantenimiento</SelectItem>
                <SelectItem value="BAJA">Baja</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Odómetro */}
      <section className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-800">Odómetro y operación</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Km actual</Label>
            <Input type="number" placeholder="60000" {...register('kmActual', { valueAsNumber: true })} />
            {errors.kmActual && <p className="text-xs text-red-500">{errors.kmActual.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Días trabajados por semana</Label>
            <Input type="number" min={1} max={7} {...register('diasTrabSemana', { valueAsNumber: true })} />
          </div>
        </div>
      </section>

      {/* Planes de mantenimiento preventivo */}
      <section className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setPlanesOpen((o) => !o)}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-zinc-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Settings size={16} className="text-zinc-500" />
            <span className="text-sm font-semibold text-zinc-800">
              Planes de mantenimiento preventivo
            </span>
            {fields.length > 0 && (
              <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {fields.length}
              </span>
            )}
          </div>
          {planesOpen ? <ChevronUp size={16} className="text-zinc-400" /> : <ChevronDown size={16} className="text-zinc-400" />}
        </button>

        {planesOpen && (
          <div className="px-6 pb-6 space-y-4 border-t border-zinc-50">
            <p className="text-xs text-zinc-500 pt-4">
              Define los intervalos de mantenimiento para este bus. El sistema alertará automáticamente cuando se acerque el próximo servicio.
            </p>

            {fields.map((field, index) => (
              <div key={field.id} className="border border-zinc-100 rounded-lg p-4 space-y-3 bg-zinc-50/50">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-zinc-600">Plan #{index + 1}</p>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Actividad */}
                {actividades.length > 0 && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">Actividad (catálogo)</Label>
                    <Select
                      value={watch(`planes.${index}.actividadId`) ?? ''}
                      onValueChange={(v) => handleActividadChange(index, v)}
                    >
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue placeholder="Seleccionar actividad..." />
                      </SelectTrigger>
                      <SelectContent>
                        {actividades.map((a) => (
                          <SelectItem key={a.id} value={a.id} className="text-xs">
                            {a.nombre}
                            {a.intervaloKm && ` — c/${a.intervaloKm.toLocaleString('es-CO')} km`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs">Nombre del plan</Label>
                  <Input
                    className="h-8 text-xs"
                    placeholder="Ej: Cambio de aceite"
                    {...register(`planes.${index}.nombre`)}
                  />
                  {errors.planes?.[index]?.nombre && (
                    <p className="text-xs text-red-500">{errors.planes[index]?.nombre?.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Cada (km)</Label>
                    <Input
                      type="number"
                      className="h-8 text-xs"
                      placeholder="5000"
                      {...register(`planes.${index}.intervaloKm`, { valueAsNumber: true })}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setValue(`planes.${index}.intervaloKm`, val)
                        if (val > 0) setValue(`planes.${index}.kmProximoMant`, (kmActual ?? 0) + val)
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Cada (días)</Label>
                    <Input
                      type="number"
                      className="h-8 text-xs"
                      placeholder="90"
                      {...register(`planes.${index}.intervaloDias`, { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Próximo mantenimiento (km)</Label>
                    <Input
                      type="number"
                      className="h-8 text-xs font-mono"
                      {...register(`planes.${index}.kmProximoMant`, { valueAsNumber: true })}
                    />
                    {errors.planes?.[index]?.kmProximoMant && (
                      <p className="text-xs text-red-500">{errors.planes[index]?.kmProximoMant?.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-100">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Alerta anticipada (km)</Label>
                    <Input type="number" className="h-8 text-xs" {...register(`planes.${index}.alertaKm`, { valueAsNumber: true })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-400">Alerta anticipada (días)</Label>
                    <Input type="number" className="h-8 text-xs" {...register(`planes.${index}.alertaDias`, { valueAsNumber: true })} />
                  </div>
                </div>
              </div>
            ))}

            <Button type="button" variant="outline" size="sm" onClick={addPlan} className="w-full border-dashed">
              <Plus size={14} className="mr-2" />
              Agregar plan de mantenimiento
            </Button>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => window.history.back()}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <><Loader2 size={14} className="mr-2 animate-spin" />Guardando...</> : 'Guardar bus'}
        </Button>
      </div>
    </form>
  )
}
