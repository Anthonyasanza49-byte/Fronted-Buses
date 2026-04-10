'use client'

import { use } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { busesApi, preventivoApi } from '@/lib/api-client'
import { BusForm, type BusFormData } from '@/components/buses/BusForm'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function EditarBusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const qc = useQueryClient()

  const { data: bus, isLoading } = useQuery({
    queryKey: ['bus', id],
    queryFn: () => busesApi.get(id),
  })

  const mutation = useMutation({
    mutationFn: async (data: BusFormData) => {
      const { planes, ...busData } = data
      await busesApi.update(id, busData)
      if (planes) {
        await Promise.all(
          planes
            .filter((p) => !bus?.planes?.find((ep) => ep.nombre === p.nombre))
            .map((plan) => preventivoApi.create({ ...plan, busId: id }))
        )
      }
    },
    onSuccess: () => {
      toast.success('Bus actualizado')
      qc.invalidateQueries({ queryKey: ['bus', id] })
      qc.invalidateQueries({ queryKey: ['buses'] })
      router.push(`/buses/${id}`)
    },
  })

  if (isLoading) return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64" />
    </div>
  )

  if (!bus) return <p className="text-sm text-zinc-500">Bus no encontrado.</p>

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href={`/buses/${id}`} className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Editar bus — {bus.codigo}</h1>
          <p className="text-sm text-zinc-500">{bus.marca} {bus.modelo}</p>
        </div>
      </div>
      <BusForm
        defaultValues={{
          codigo: bus.codigo,
          placa: bus.placa,
          nombre: bus.nombre,
          marca: bus.marca,
          modelo: bus.modelo,
          anio: bus.anio,
          tipo: bus.tipo,
          estado: bus.estado,
          kmActual: bus.kmActual,
          diasTrabSemana: bus.diasTrabSemana,
          critico: bus.critico,
        }}
        existingPlanes={bus.planes}
        onSubmit={mutation.mutateAsync}
        isLoading={mutation.isPending}
      />
    </div>
  )
}
