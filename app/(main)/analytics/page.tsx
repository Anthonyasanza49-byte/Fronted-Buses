'use client'

import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/lib/api-client'
import { StatCard } from '@/components/ui/stat-card'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart3, TrendingDown, Activity, CheckSquare } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, PieChart, Pie, Cell,
} from 'recharts'

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function AnalyticsPage() {
  const { data: costos = [], isLoading } = useQuery({
    queryKey: ['analytics-costos'],
    queryFn: () => dashboardApi.costos(6),
  })

  const totalCorrectivo = costos.reduce((s, c) => s + c.correctivo, 0)
  const totalPreventivo = costos.reduce((s, c) => s + c.preventivo, 0)
  const totalRepuestos  = costos.reduce((s, c) => s + c.repuestos, 0)
  const totalGeneral    = costos.reduce((s, c) => s + c.total, 0)

  const pieData = [
    { name: 'Correctivo', value: totalCorrectivo },
    { name: 'Preventivo', value: totalPreventivo },
    { name: 'Repuestos',  value: totalRepuestos },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Analytics</h1>
        <p className="text-sm text-zinc-500">Análisis de costos y rendimiento de la flota</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Gasto total (6M)" value={formatCurrency(totalGeneral)} icon={BarChart3} variant="info" />
        <StatCard label="Correctivo" value={formatCurrency(totalCorrectivo)} icon={TrendingDown} variant="danger"
          description={`${totalGeneral > 0 ? Math.round((totalCorrectivo / totalGeneral) * 100) : 0}% del total`} />
        <StatCard label="Preventivo" value={formatCurrency(totalPreventivo)} icon={CheckSquare} variant="success"
          description={`${totalGeneral > 0 ? Math.round((totalPreventivo / totalGeneral) * 100) : 0}% del total`} />
        <StatCard label="Repuestos" value={formatCurrency(totalRepuestos)} icon={Activity} variant="warning" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-zinc-800 mb-4">Costos por mes</h3>
          {isLoading ? <Skeleton className="h-56 w-full" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={costos} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(v) => [formatCurrency(Number(v))]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="correctivo" name="Correctivo" fill="#ef4444" radius={[2, 2, 0, 0]} />
                <Bar dataKey="preventivo" name="Preventivo" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="repuestos"  name="Repuestos"  fill="#f59e0b" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart */}
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-zinc-800 mb-4">Distribución de costos</h3>
          {isLoading ? <Skeleton className="h-56 w-full" /> : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value">
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [formatCurrency(Number(v))]} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map((entry, i) => (
                  <div key={entry.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                      <span className="text-zinc-600">{entry.name}</span>
                    </div>
                    <span className="font-semibold text-zinc-800">
                      {totalGeneral > 0 ? Math.round((entry.value / totalGeneral) * 100) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
