'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usuariosApi } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Users, Plus, ToggleLeft, ToggleRight, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { cn, formatDate } from '@/lib/utils'
import type { UserRol } from '@/types'

const ROL_LABELS: Record<UserRol, string> = {
  ADMIN:       'Administrador',
  JEFE_TALLER: 'Jefe de taller',
  TECNICO:     'Técnico',
  BODEGUERO:   'Bodeguero',
  SUPERVISOR:  'Supervisor',
}

const ROL_COLORS: Record<UserRol, string> = {
  ADMIN:       'bg-red-100 text-red-700',
  SUPERVISOR:  'bg-purple-100 text-purple-700',
  JEFE_TALLER: 'bg-blue-100 text-blue-700',
  TECNICO:     'bg-emerald-100 text-emerald-700',
  BODEGUERO:   'bg-orange-100 text-orange-700',
}

const schema = z.object({
  nombre: z.string().min(1, 'Requerido'),
  email: z.string().email('Email inválido'),
  rol: z.enum(['ADMIN', 'JEFE_TALLER', 'TECNICO', 'BODEGUERO', 'SUPERVISOR']),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
})
type FormData = z.infer<typeof schema>

export default function UsuariosPage() {
  const [showForm, setShowForm] = useState(false)
  const qc = useQueryClient()

  const { data: usuarios = [], isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: usuariosApi.list,
  })

  const create = useMutation({
    mutationFn: usuariosApi.create,
    onSuccess: () => {
      toast.success('Usuario creado')
      qc.invalidateQueries({ queryKey: ['usuarios'] })
      setShowForm(false)
      reset()
    },
  })

  const toggle = useMutation({
    mutationFn: (id: string) => usuariosApi.toggleActive(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { rol: 'TECNICO' },
  })

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Gestión de usuarios</h1>
          <p className="text-sm text-zinc-500">{usuarios.length} usuarios registrados</p>
        </div>
        <Button onClick={() => setShowForm(true)} disabled={showForm}>
          <Plus size={16} className="mr-2" />Nuevo usuario
        </Button>
      </div>

      {/* Create form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-zinc-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-zinc-800">Nuevo usuario</h3>
            <button onClick={() => { setShowForm(false); reset() }} className="text-zinc-400 hover:text-zinc-600">
              <X size={16} />
            </button>
          </div>
          <form onSubmit={handleSubmit((d) => create.mutate(d))} className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Nombre completo</Label>
              <Input placeholder="Juan Pérez" {...register('nombre')} />
              {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" placeholder="juan@fleetops.com" {...register('email')} />
              {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Rol</Label>
              <Select defaultValue="TECNICO" onValueChange={(v) => setValue('rol', v as UserRol)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ROL_LABELS).map(([v, l]) => (
                    <SelectItem key={v} value={v}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Contraseña inicial</Label>
              <Input type="password" placeholder="Mínimo 8 caracteres" {...register('password')} />
              {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
            </div>
            <div className="col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setShowForm(false); reset() }}>Cancelar</Button>
              <Button type="submit" size="sm" disabled={create.isPending}>Crear usuario</Button>
            </div>
          </form>
        </div>
      )}

      {/* Users table */}
      <div className="bg-white rounded-xl border border-zinc-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-zinc-50">
              <TableHead className="font-semibold text-zinc-600">Nombre</TableHead>
              <TableHead className="font-semibold text-zinc-600">Email</TableHead>
              <TableHead className="font-semibold text-zinc-600">Rol</TableHead>
              <TableHead className="font-semibold text-zinc-600">Registrado</TableHead>
              <TableHead className="font-semibold text-zinc-600">Estado</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}</TableRow>
              ))
            ) : (
              usuarios.map((u) => (
                <TableRow key={u.id} className="hover:bg-zinc-50">
                  <TableCell className="font-medium text-zinc-800">{u.nombre}</TableCell>
                  <TableCell className="text-sm text-zinc-500">{u.email}</TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', ROL_COLORS[u.rol])}>
                      {ROL_LABELS[u.rol]}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-zinc-500">{formatDate(u.createdAt)}</TableCell>
                  <TableCell>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', u.activo ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500')}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => toggle.mutate(u.id)}
                      className="text-zinc-400 hover:text-zinc-600 transition-colors"
                      title={u.activo ? 'Desactivar' : 'Activar'}
                    >
                      {u.activo ? <ToggleRight size={18} className="text-emerald-500" /> : <ToggleLeft size={18} />}
                    </button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
