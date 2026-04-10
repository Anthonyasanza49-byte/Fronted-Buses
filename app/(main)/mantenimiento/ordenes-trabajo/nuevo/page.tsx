'use client'

import { Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { otApi, busesApi } from '@/lib/api-client'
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
  busId:    z.string().min(1, 'Selecciona un bus'),
  tipo:     z.enum(['CORRECTIVO', 'PREVENTIVO']),
  prioridad: z.enum(['BAJA', 'NORMAL', 'ALTA', 'URGENTE']),
  titulo:   z.string().min(1, 'Requerido'),
  descripcion: z.string().optional(),
  tecnicoNombre: z.string().optional(),
  kmInicio: z.number().optional(),
})
type FormData = z.infer<typeof schema>

function NuevaOTContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const qc = useQueryClient()

  const initialBusId = searchParams.get('bus') ?? undefined
  const initialTipo = (searchParams.get('tipo') ?? 'CORRECTIVO') as 'CORRECTIVO' | 'PREVENTIVO'

  const { data: buses } = useQuery({
    queryKey: ['buses-list'],
    queryFn: () => busesApi.list({ limit: 200 }),
  })

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      busId:    initialBusId ?? '',
      tipo:     initialTipo,
      prioridad: 'NORMAL',
    },
  })

  const mutation = useMutation({
    mutationFn: (data: FormData) => otApi.create(data),
    onSuccess: (ot) => {
      toast.success('Orden de trabajo creada')
      qc.invalidateQueries({ queryKey: ['ordenes-trabajo'] })
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] })
      router.push(`/mantenimiento/ordenes-trabajo/${ot.id}`)
    },
  })

  return (
    <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Bus</Label>
        <Select defaultValue={initialBusId} onValueChange={(v) => setValue('busId', v)}>
          <SelectTrigger><SelectValue placeholder="Seleccionar bus..." /></SelectTrigger>
          <SelectContent>
            {(buses?.data ?? []).map((b) => (
              <SelectItem key={b.id} value={b.id}>{b.codigo} — {b.nombre ?? b.placa}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.busId && <p className="text-xs text-red-500">{errors.busId.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Tipo</Label>
          <Select defaultValue={initialTipo} onValueChange={(v) => setValue('tipo', v as FormData['tipo'])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="CORRECTIVO">Correctivo</SelectItem>
              <SelectItem value="PREVENTIVO">Preventivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Prioridad</Label>
          <Select defaultValue="NORMAL" onValueChange={(v) => setValue('prioridad', v as FormData['prioridad'])}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="BAJA">Baja</SelectItem>
              <SelectItem value="NORMAL">Normal</SelectItem>
              <SelectItem value="ALTA">Alta</SelectItem>
              <SelectItem value="URGENTE">Urgente</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Título</Label>
        <Input placeholder="Ej: Falla en sistema de frenos" {...register('titulo')} />
        {errors.titulo && <p className="text-xs text-red-500">{errors.titulo.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>Descripción (opcional)</Label>
        <Input placeholder="Descripción detallada del problema..." {...register('descripcion')} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Técnico asignado (opcional)</Label>
          <Input placeholder="Nombre del técnico" {...register('tecnicoNombre')} />
        </div>
        <div className="space-y-1.5">
          <Label>Km al abrir (opcional)</Label>
          <Input type="number" placeholder="Ej: 65000" {...register('kmInicio', { valueAsNumber: true })} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Creando...</> : 'Crear OT'}
        </Button>
      </div>
    </form>
  )
}

export default function NuevaOTPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/mantenimiento/ordenes-trabajo" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nueva Orden de Trabajo</h1>
          <p className="text-sm text-zinc-500">Crear una OT correctiva o preventiva</p>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6">
        <Suspense fallback={<p className="text-sm text-zinc-400">Cargando...</p>}>
          <NuevaOTContent />
        </Suspense>
      </div>
    </div>
  )
}
