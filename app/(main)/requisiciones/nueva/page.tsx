'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { requisicionesApi, bodegaApi } from '@/lib/api-client'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { ChevronLeft, Plus, Trash2, Loader2 } from 'lucide-react'
import Link from 'next/link'

const detalleSchema = z.object({
  repuestoId: z.string().min(1, 'Selecciona un repuesto'),
  cantidad:   z.number().min(1, 'Mínimo 1'),
})

const schema = z.object({
  titulo:   z.string().min(1, 'Requerido'),
  notas:    z.string().optional(),
  detalles: z.array(detalleSchema).min(1, 'Agrega al menos un repuesto'),
})
type FormData = z.infer<typeof schema>

export default function NuevaRequisicionPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data: repuestos } = useQuery({
    queryKey: ['repuestos-list'],
    queryFn: () => bodegaApi.repuestos.list({ limit: 500 }),
  })

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { detalles: [{ repuestoId: '', cantidad: 1 }] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'detalles' })

  const mutation = useMutation({
    mutationFn: (data: FormData) => requisicionesApi.create(data),
    onSuccess: (req) => {
      toast.success('Requisición creada')
      qc.invalidateQueries({ queryKey: ['requisiciones'] })
      router.push(`/requisiciones/${req.id}`)
    },
  })

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/requisiciones" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nueva Requisición</h1>
          <p className="text-sm text-zinc-500">Solicitud de compra de repuestos</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
          <div className="space-y-1.5">
            <Label>Título de la requisición</Label>
            <Input placeholder="Ej: Repuestos para mantenimiento preventivo" {...register('titulo')} />
            {errors.titulo && <p className="text-xs text-red-500">{errors.titulo.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Notas (opcional)</Label>
            <Input placeholder="Observaciones o justificación" {...register('notas')} />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-700">Repuestos solicitados</h3>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className="flex items-end gap-3">
              <div className="flex-1 space-y-1.5">
                <Label className="text-xs">Repuesto</Label>
                <Select onValueChange={(v) => setValue(`detalles.${index}.repuestoId`, v)}>
                  <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                  <SelectContent>
                    {(repuestos?.data ?? []).map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.codigo} — {r.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-24 space-y-1.5">
                <Label className="text-xs">Cantidad</Label>
                <Input type="number" min={1} {...register(`detalles.${index}.cantidad`, { valueAsNumber: true })} />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-zinc-400 hover:text-red-500"
                onClick={() => remove(index)}
                disabled={fields.length === 1}
              >
                <Trash2 size={14} />
              </Button>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full border-dashed"
            onClick={() => append({ repuestoId: '', cantidad: 1 })}
          >
            <Plus size={14} className="mr-2" />Agregar repuesto
          </Button>

          {errors.detalles && (
            <p className="text-xs text-red-500">
              {typeof errors.detalles.message === 'string' ? errors.detalles.message : 'Revisa los repuestos'}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Creando...</> : 'Crear requisición'}
          </Button>
        </div>
      </form>
    </div>
  )
}
