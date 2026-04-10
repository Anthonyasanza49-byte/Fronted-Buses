'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/lib/api-client'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

export function DisponibilidadChart() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-disponibilidad'],
    queryFn: () => dashboardApi.disponibilidad(14),
  })

  if (isLoading) return <Skeleton className="h-48 w-full" />

  const chartData = (data ?? []).map((d) => ({
    fecha: format(parseISO(d.fecha), 'dd MMM', { locale: es }),
    disponibilidad: d.porcentaje,
  }))

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="gradDisp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="fecha" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
        <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} unit="%" />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
          formatter={(v) => [`${Number(v)}%`, 'Disponibilidad']}
        />
        <Area
          type="monotone"
          dataKey="disponibilidad"
          stroke="#3b82f6"
          strokeWidth={2}
          fill="url(#gradDisp)"
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
