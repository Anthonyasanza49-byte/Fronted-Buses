'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { dashboardApi, otApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { AlertTriangle, ClipboardList } from 'lucide-react'
import type { AlertaPreventiva } from '@/types'
import { toast } from 'sonner'

function AlertaRow({ alerta }: { alerta: AlertaPreventiva }) {
  const qc = useQueryClient()
  const generarOT = useMutation({
    mutationFn: () =>
      otApi.create({
        busId: alerta.busId,
        tipo: 'PREVENTIVO',
        titulo: alerta.planNombre,
        prioridad: alerta.estado === 'VENCIDO' ? 'URGENTE' : 'ALTA',
        descripcion: `Mantenimiento preventivo generado desde alerta. km actual: ${alerta.kmActual}`,
      }),
    onSuccess: () => {
      toast.success('OT preventiva creada')
      qc.invalidateQueries({ queryKey: ['alertas-preventivo'] })
      qc.invalidateQueries({ queryKey: ['ots'] })
    },
  })

  return (
    <div className="flex items-center gap-3 py-3 border-b border-zinc-50 last:border-0">
      <AlertTriangle
        size={15}
        className={cn('flex-shrink-0 mt-0.5', alerta.estado === 'VENCIDO' ? 'text-red-500' : 'text-orange-500')}
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-800 truncate">
          {alerta.busCodigo} — {alerta.planNombre}
        </p>
        <p className="text-xs text-zinc-400">
          {alerta.estado === 'VENCIDO'
            ? `Vencido hace ${Math.abs(alerta.kmRestante).toLocaleString('es-CO')} km`
            : `Faltan ${alerta.kmRestante.toLocaleString('es-CO')} km`
          }
        </p>
      </div>
      <span className={cn(
        'text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap',
        alerta.estado === 'VENCIDO' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
      )}>
        {alerta.estado}
      </span>
      <Button
        size="sm"
        variant="outline"
        className="h-7 text-xs px-2 flex-shrink-0"
        onClick={() => generarOT.mutate()}
        disabled={generarOT.isPending}
      >
        <ClipboardList size={12} className="mr-1" />
        Generar OT
      </Button>
    </div>
  )
}

export function AlertasPreventivo() {
  const { data: alertas = [], isLoading } = useQuery({
    queryKey: ['alertas-preventivo'],
    queryFn: dashboardApi.alertasPreventivo,
    staleTime: 2 * 60 * 1000,
  })

  if (isLoading) return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
    </div>
  )

  if (alertas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
        <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
          <AlertTriangle size={18} className="text-emerald-500" />
        </div>
        <p className="text-sm text-zinc-500">Sin alertas activas</p>
      </div>
    )
  }

  return (
    <div>
      {alertas.map((a) => <AlertaRow key={a.id} alerta={a} />)}
    </div>
  )
}
