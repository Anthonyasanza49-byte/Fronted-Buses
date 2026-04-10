'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ordenesCompraApi, requisicionesApi, maestrosApi, bodegaApi } from '@/lib/api-client'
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

const lineaSchema = z.object({
  repuestoId:    z.string().min(1, 'Requerido'),
  cantidad:      z.number().min(1),
  precioUnitario: z.number().min(0),
})

const schema = z.object({
  proveedorId:         z.string().min(1, 'Selecciona un proveedor'),
  requisicionId:       z.string().optional(),
  fechaEntregaEsperada: z.string().optional(),
  notas:               z.string().optional(),
  detalles:            z.array(lineaSchema).min(1, 'Agrega al menos un ítem'),
})
type FormData = z.infer<typeof schema>

function NuevaOCContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const qc = useQueryClient()

  const requisicionId = searchParams.get('requisicionId') ?? undefined

  const { data: proveedores = [] } = useQuery({
    queryKey: ['proveedores'],
    queryFn: maestrosApi.proveedores.list,
  })

  const { data: repuestos } = useQuery({
    queryKey: ['repuestos-list'],
    queryFn: () => bodegaApi.repuestos.list({ limit: 500 }),
  })

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      requisicionId,
      detalles: [{ repuestoId: '', cantidad: 1, precioUnitario: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'detalles' })

  const mutation = useMutation({
    mutationFn: (data: FormData) => ordenesCompraApi.create(data),
    onSuccess: (oc) => {
      toast.success('Orden de compra creada')
      qc.invalidateQueries({ queryKey: ['ordenes-compra'] })
      router.push(`/ordenes-compra/${oc.id}`)
    },
  })

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-5">
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-semibold text-zinc-700">Datos generales</h3>
        <div className="space-y-1.5">
          <Label>Proveedor</Label>
          <Select onValueChange={(v) => setValue('proveedorId', v)}>
            <SelectTrigger><SelectValue placeholder="Seleccionar proveedor..." /></SelectTrigger>
            <SelectContent>
              {proveedores.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.proveedorId && <p className="text-xs text-red-500">{errors.proveedorId.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Fecha entrega esperada</Label>
            <Input type="date" {...register('fechaEntregaEsperada')} />
          </div>
          {requisicionId && (
            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-400">Requisición origen</Label>
              <Input value={requisicionId} disabled className="bg-zinc-50 text-xs" />
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Notas (opcional)</Label>
          <Input placeholder="Condiciones de pago, instrucciones de entrega..." {...register('notas')} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-700">Líneas de la OC</h3>

        {fields.map((field, index) => (
          <div key={field.id} className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs">Repuesto</Label>
              <Select onValueChange={(v) => setValue(`detalles.${index}.repuestoId`, v)}>
                <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                <SelectContent>
                  {(repuestos?.data ?? []).map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.codigo} — {r.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-20 space-y-1.5">
              <Label className="text-xs">Cant.</Label>
              <Input type="number" min={1} {...register(`detalles.${index}.cantidad`, { valueAsNumber: true })} />
            </div>
            <div className="w-28 space-y-1.5">
              <Label className="text-xs">Precio unit.</Label>
              <Input type="number" step="0.01" {...register(`detalles.${index}.precioUnitario`, { valueAsNumber: true })} />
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
          onClick={() => append({ repuestoId: '', cantidad: 1, precioUnitario: 0 })}
        >
          <Plus size={14} className="mr-2" />Agregar línea
        </Button>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Creando...</> : 'Crear OC'}
        </Button>
      </div>
    </form>
  )
}

export default function NuevaOCPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/ordenes-compra" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nueva Orden de Compra</h1>
          <p className="text-sm text-zinc-500">Generar OC para un proveedor</p>
        </div>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-400">Cargando...</p>}>
        <NuevaOCContent />
      </Suspense>
    </div>
  )
}
