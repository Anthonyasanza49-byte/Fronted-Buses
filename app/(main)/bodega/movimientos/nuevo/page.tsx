'use client'

import { useRouter } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bodegaApi } from '@/lib/api-client'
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
  repuestoId: z.string().min(1, 'Selecciona un repuesto'),
  tipo:       z.enum(['ENTRADA', 'SALIDA', 'AJUSTE']),
  cantidad:   z.number().min(0.01, 'Ingresa una cantidad'),
  motivo:     z.string().min(1, 'Requerido'),
  referencia: z.string().optional(),
})
type FormData = z.infer<typeof schema>

export default function NuevoMovimientoPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data: repuestos } = useQuery({
    queryKey: ['repuestos-list'],
    queryFn: () => bodegaApi.repuestos.list({ limit: 500 }),
  })

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { tipo: 'ENTRADA' },
  })

  const mutation = useMutation({
    mutationFn: (data: FormData) => bodegaApi.movimientos.create(data),
    onSuccess: () => {
      toast.success('Movimiento registrado')
      qc.invalidateQueries({ queryKey: ['movimientos'] })
      qc.invalidateQueries({ queryKey: ['repuestos'] })
      qc.invalidateQueries({ queryKey: ['bodega-bajo-stock'] })
      router.push('/bodega/movimientos')
    },
  })

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/bodega/movimientos" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Registrar movimiento</h1>
          <p className="text-sm text-zinc-500">Entrada, salida o ajuste de stock</p>
        </div>
      </div>

      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="bg-white rounded-xl border border-zinc-100 shadow-sm p-6 space-y-4">
        <div className="space-y-1.5">
          <Label>Repuesto</Label>
          <Select onValueChange={(v) => setValue('repuestoId', v)}>
            <SelectTrigger><SelectValue placeholder="Seleccionar repuesto..." /></SelectTrigger>
            <SelectContent>
              {(repuestos?.data ?? []).map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.codigo} — {r.nombre} (stock: {r.stockActual})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.repuestoId && <p className="text-xs text-red-500">{errors.repuestoId.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select defaultValue="ENTRADA" onValueChange={(v) => setValue('tipo', v as FormData['tipo'])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ENTRADA">Entrada</SelectItem>
                <SelectItem value="SALIDA">Salida</SelectItem>
                <SelectItem value="AJUSTE">Ajuste</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Cantidad</Label>
            <Input type="number" step="0.01" placeholder="0" {...register('cantidad', { valueAsNumber: true })} />
            {errors.cantidad && <p className="text-xs text-red-500">{errors.cantidad.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Motivo</Label>
          <Input placeholder="Ej: Compra OC-001, Uso en OT-045..." {...register('motivo')} />
          {errors.motivo && <p className="text-xs text-red-500">{errors.motivo.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label>Referencia (opcional)</Label>
          <Input placeholder="N° OC, OT, factura..." {...register('referencia')} />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={14} className="mr-2 animate-spin" />Registrando...</> : 'Registrar movimiento'}
          </Button>
        </div>
      </form>
    </div>
  )
}
