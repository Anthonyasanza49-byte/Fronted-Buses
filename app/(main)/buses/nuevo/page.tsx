'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { busesApi, preventivoApi } from '@/lib/api-client'
import { BusForm, type BusFormData } from '@/components/buses/BusForm'
import { toast } from 'sonner'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function NuevoBusPage() {
  const router = useRouter()

  const mutation = useMutation({
    mutationFn: async (data: BusFormData) => {
      const { planes, ...busData } = data
      const bus = await busesApi.create(busData)
      // Create preventive plans if provided
      if (planes && planes.length > 0) {
        await Promise.all(
          planes.map((plan) =>
            preventivoApi.create({ ...plan, busId: bus.id })
          )
        )
      }
      return bus
    },
    onSuccess: (bus) => {
      toast.success('Bus registrado correctamente')
      router.push(`/buses/${bus.id}`)
    },
  })

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/buses" className="text-zinc-400 hover:text-zinc-600 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Nuevo bus</h1>
          <p className="text-sm text-zinc-500">Registra una nueva unidad en la flota</p>
        </div>
      </div>
      <BusForm
        onSubmit={(data) => mutation.mutateAsync(data).then(() => {})}
        isLoading={mutation.isPending}
      />
    </div>
  )
}
