'use client'

import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { correctivoApi, busesApi } from '@/lib/api-client'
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
  busId:       z.string().min(1, 'Selecciona un bus'),
  descripcion: z.string().min(1, 'Requerido'),
  tecnicoId:   z.string().optional(),
  notas:       z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function NuevoCorrectivoPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data: buses } = useQuery({
    queryKey: ['buses-list'],
    queryFn: () => busesApi.list({ limit: 200 }),
  })

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const mutation = useMutation({
    mutationFn: (data: FormData) => correctivoApi.create(data),
    onSuccess: () => {
      toast.success('Avería registrada')
      qc.invalidateQueries({ queryKey: ['correctivo'] })
      router.push('/mantenimiento/correctivo')
    },
  })

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/mantenimiento/correctivo" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Registrar avería</h1>
          <p className="text-sm text-zinc-500">Registra un fallo o avería correctiva</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <div className="space-y-1.5">
          <Label>Bus</Label>
          <Select onValueChange={(v) => setValue('busId', v)}>
            <SelectTrigger><SelectValue placeholder="Seleccionar bus..." /></SelectTrigger>
            <SelectContent>
              {(buses?.data ?? []).map((b) => (
                <SelectItem key={b.id} value={b.id}>{b.codigo} — {b.nombre ?? b.placa}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.busId && <p className="text-xs text-red-500">{errors.busId.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Descripción de la avería</Label>
          <Input placeholder="Ej: Falla en sistema de frenos, ruido en motor..." {...register('descripcion')} />
          {errors.descripcion && <p className="text-xs text-red-500">{errors.descripcion.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Notas adicionales (opcional)</Label>
          <Input placeholder="Síntomas, condiciones, historial..." {...register('notas')} />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Guardando...</> : 'Registrar avería'}
          </Button>
        </div>
      </form>
    </div>
  )
}
