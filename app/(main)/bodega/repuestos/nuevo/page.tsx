'use client'

import { useRouter } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { bodegaApi } from '@/lib/api-client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { ChevronLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'

const schema = z.object({
  codigo:       z.string().min(1, 'Requerido'),
  nombre:       z.string().min(1, 'Requerido'),
  descripcion:  z.string().optional(),
  unidadMedida: z.string().min(1, 'Requerido'),
  stockActual:  z.number().min(0),
  stockMinimo:  z.number().min(0),
  precioUnitario: z.number().min(0).optional(),
})
type FormData = z.infer<typeof schema>

export default function NuevoRepuestoPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { stockActual: 0, stockMinimo: 0, unidadMedida: 'UN' },
  })

  const mutation = useMutation({
    mutationFn: (data: FormData) => bodegaApi.repuestos.create(data),
    onSuccess: () => {
      toast.success('Repuesto creado correctamente')
      qc.invalidateQueries({ queryKey: ['repuestos'] })
      router.push('/bodega/repuestos')
    },
  })

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/bodega/repuestos" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nuevo repuesto</h1>
          <p className="text-sm text-zinc-500">Agregar repuesto al catálogo de bodega</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Código</Label>
            <Input placeholder="REP-001" {...register('codigo')} />
            {errors.codigo && <p className="text-xs text-red-500">{errors.codigo.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Unidad de medida</Label>
            <Input placeholder="UN, LT, KG..." {...register('unidadMedida')} />
            {errors.unidadMedida && <p className="text-xs text-red-500">{errors.unidadMedida.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Nombre</Label>
          <Input placeholder="Ej: Filtro de aceite" {...register('nombre')} />
          {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Descripción (opcional)</Label>
          <Input placeholder="Descripción o especificación técnica" {...register('descripcion')} />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Stock inicial</Label>
            <Input type="number" {...register('stockActual', { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Stock mínimo</Label>
            <Input type="number" {...register('stockMinimo', { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Precio unitario</Label>
            <Input type="number" step="0.01" {...register('precioUnitario', { valueAsNumber: true })} />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Guardando...</> : 'Guardar repuesto'}
          </Button>
        </div>
      </form>
    </div>
  )
}
