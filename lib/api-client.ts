'use client'

import { toast } from 'sonner'
import { handleDemoRequest } from '@/lib/demo-api'

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api'
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

// ─── Token management ─────────────────────────────────────────────────────────
// Token stored in sessionStorage (clears on tab close)
// For persistent sessions, switch to localStorage or HttpOnly cookies

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem('fleet_token')
}

export function setToken(token: string) {
  if (typeof window !== 'undefined') sessionStorage.setItem('fleet_token', token)
}

export function clearToken() {
  if (typeof window !== 'undefined') sessionStorage.removeItem('fleet_token')
}

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()
  if (DEMO_MODE) {
    try {
      return await handleDemoRequest<T>(path, options, token)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error en modo demo'
      throw new Error(message)
    }
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> ?? {}),
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (res.status === 401) {
    clearToken()
    window.location.href = '/login'
    throw new Error('Sesión expirada')
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const message = body?.message ?? body?.error ?? `Error ${res.status}`
    toast.error(message)
    throw new Error(message)
  }

  if (res.status === 204) return undefined as T
  return res.json()
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v))
  }
  const str = q.toString()
  return str ? `?${str}` : ''
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: import('@/types').AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<import('@/types').AuthUser>('/auth/me'),
}

// ─── Buses ────────────────────────────────────────────────────────────────────
export const busesApi = {
  list: (params?: { page?: number; limit?: number; q?: string; estado?: string }) =>
    request<import('@/types').PaginatedResponse<import('@/types').Bus>>(
      `/buses${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').Bus & { lecturas: import('@/types').LecturaMedidor[]; planes: import('@/types').PlanPreventivoBus[] }>(`/buses/${id}`),

  create: (data: unknown) =>
    request<import('@/types').Bus>('/buses', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: unknown) =>
    request<import('@/types').Bus>(`/buses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) =>
    request<void>(`/buses/${id}`, { method: 'DELETE' }),

  addKm: (id: string, data: { km: number; fecha: string; notas?: string }) =>
    request<{ lectura: import('@/types').LecturaMedidor; alertasDisparadas: import('@/types').AlertaPreventiva[] }>(
      `/buses/${id}/km`,
      { method: 'POST', body: JSON.stringify(data) }
    ),
}

// ─── Mantenimiento Preventivo ─────────────────────────────────────────────────
export const preventivoApi = {
  list: (params?: { busId?: string; estado?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').MantenimientoPreventivo>>(
      `/mantenimiento/preventivo${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').MantenimientoPreventivo>(`/mantenimiento/preventivo/${id}`),

  create: (data: unknown) =>
    request<import('@/types').MantenimientoPreventivo>('/mantenimiento/preventivo', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: unknown) =>
    request<import('@/types').MantenimientoPreventivo>(`/mantenimiento/preventivo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  completar: (id: string) =>
    request<import('@/types').MantenimientoPreventivo>(`/mantenimiento/preventivo/${id}/completar`, {
      method: 'POST',
    }),
}

// ─── Mantenimiento Correctivo ─────────────────────────────────────────────────
export const correctivoApi = {
  list: (params?: { busId?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').MantenimientoCorrectivo>>(
      `/mantenimiento/correctivo${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').MantenimientoCorrectivo>(`/mantenimiento/correctivo/${id}`),

  create: (data: unknown) =>
    request<import('@/types').MantenimientoCorrectivo>('/mantenimiento/correctivo', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}

// ─── Órdenes de Trabajo ───────────────────────────────────────────────────────
export const otApi = {
  list: (params?: { estado?: string; tipo?: string; busId?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').OrdenTrabajo>>(
      `/mantenimiento/ordenes-trabajo${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').OrdenTrabajo>(`/mantenimiento/ordenes-trabajo/${id}`),

  create: (data: unknown) =>
    request<import('@/types').OrdenTrabajo>('/mantenimiento/ordenes-trabajo', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: unknown) =>
    request<import('@/types').OrdenTrabajo>(`/mantenimiento/ordenes-trabajo/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  addDetalle: (id: string, data: unknown) =>
    request<import('@/types').DetalleOT>(`/mantenimiento/ordenes-trabajo/${id}/detalles`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  addRepuesto: (id: string, data: unknown) =>
    request<import('@/types').RepuestoUsado>(`/mantenimiento/ordenes-trabajo/${id}/repuestos`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}

// ─── Bodega ───────────────────────────────────────────────────────────────────
export const bodegaApi = {
  repuestos: {
    list: (params?: { q?: string; familiaId?: string; critico?: boolean; bajoStock?: boolean; page?: number; limit?: number }) =>
      request<import('@/types').PaginatedResponse<import('@/types').Repuesto>>(
        `/bodega/repuestos${buildQuery(params ?? {})}`
      ),

    get: (id: string) =>
      request<import('@/types').Repuesto>(`/bodega/repuestos/${id}`),

    create: (data: unknown) =>
      request<import('@/types').Repuesto>('/bodega/repuestos', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    update: (id: string, data: unknown) =>
      request<import('@/types').Repuesto>(`/bodega/repuestos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },

  movimientos: {
    list: (params?: { repuestoId?: string; tipo?: string; page?: number; limit?: number }) =>
      request<import('@/types').PaginatedResponse<import('@/types').MovimientoBodega>>(
        `/bodega/movimientos${buildQuery(params ?? {})}`
      ),

    create: (data: unknown) =>
      request<import('@/types').MovimientoBodega>('/bodega/movimientos', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  bajoStock: () =>
    request<import('@/types').Repuesto[]>('/bodega/bajo-stock'),
}

// ─── Neumáticos ───────────────────────────────────────────────────────────────
export const neumaticosApi = {
  list: (params?: { busId?: string; estado?: string; q?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').Neumatico>>(
      `/neumaticos${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').Neumatico>(`/neumaticos/${id}`),

  create: (data: unknown) =>
    request<import('@/types').Neumatico>('/neumaticos', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: unknown) =>
    request<import('@/types').Neumatico>(`/neumaticos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  instalar: (id: string, data: { busId: string; posicion: string }) =>
    request<import('@/types').Neumatico>(`/neumaticos/${id}/instalar`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  retirar: (id: string, data: { motivo: string }) =>
    request<import('@/types').Neumatico>(`/neumaticos/${id}/retirar`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  porBus: (busId: string) =>
    request<import('@/types').Neumatico[]>(`/neumaticos/bus/${busId}`),
}

// ─── Requisiciones ────────────────────────────────────────────────────────────
export const requisicionesApi = {
  list: (params?: { estado?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').Requisicion>>(
      `/requisiciones${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').Requisicion>(`/requisiciones/${id}`),

  create: (data: unknown) =>
    request<import('@/types').Requisicion>('/requisiciones', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  enviar: (id: string) =>
    request<import('@/types').Requisicion>(`/requisiciones/${id}/enviar`, { method: 'POST' }),

  aprobar: (id: string) =>
    request<import('@/types').Requisicion>(`/requisiciones/${id}/aprobar`, { method: 'POST' }),

  rechazar: (id: string, motivo: string) =>
    request<import('@/types').Requisicion>(`/requisiciones/${id}/rechazar`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    }),
}

// ─── Órdenes de Compra ────────────────────────────────────────────────────────
export const ordenesCompraApi = {
  list: (params?: { estado?: string; page?: number; limit?: number }) =>
    request<import('@/types').PaginatedResponse<import('@/types').OrdenCompra>>(
      `/ordenes-compra${buildQuery(params ?? {})}`
    ),

  get: (id: string) =>
    request<import('@/types').OrdenCompra>(`/ordenes-compra/${id}`),

  create: (data: unknown) =>
    request<import('@/types').OrdenCompra>('/ordenes-compra', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: unknown) =>
    request<import('@/types').OrdenCompra>(`/ordenes-compra/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  recibir: (id: string, data: unknown) =>
    request<import('@/types').OrdenCompra>(`/ordenes-compra/${id}/recibir`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}

// ─── Dashboard / Analytics ────────────────────────────────────────────────────
export const dashboardApi = {
  stats: () =>
    request<import('@/types').DashboardStats>('/dashboard/stats'),

  alertasPreventivo: () =>
    request<import('@/types').AlertaPreventiva[]>('/dashboard/alertas-preventivo'),

  disponibilidad: (dias?: number) =>
    request<import('@/types').DisponibilidadDia[]>(`/dashboard/disponibilidad${buildQuery({ dias })}`),

  costos: (meses?: number) =>
    request<import('@/types').CostoMensual[]>(`/dashboard/costos${buildQuery({ meses })}`),
}

// ─── Maestros ─────────────────────────────────────────────────────────────────
export const maestrosApi = {
  proveedores: {
    list: () => request<import('@/types').Proveedor[]>('/maestros/proveedores'),
    create: (data: unknown) =>
      request<import('@/types').Proveedor>('/maestros/proveedores', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (id: string, data: unknown) =>
      request<import('@/types').Proveedor>(`/maestros/proveedores/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },

  actividades: {
    list: () => request<import('@/types').Actividad[]>('/maestros/actividades'),
    create: (data: unknown) =>
      request<import('@/types').Actividad>('/maestros/actividades', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  familias: {
    list: () => request<import('@/types').FamiliaRepuesto[]>('/maestros/familias'),
  },
}

// ─── Predictivo ───────────────────────────────────────────────────────────────
export const predictivoApi = {
  list: () => request<import('@/types').PrediccionFalla[]>('/predictivo'),
}

// ─── Usuarios ─────────────────────────────────────────────────────────────────
export const usuariosApi = {
  list: () => request<import('@/types').Usuario[]>('/admin/usuarios'),

  create: (data: unknown) =>
    request<import('@/types').Usuario>('/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: unknown) =>
    request<import('@/types').Usuario>(`/admin/usuarios/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleActive: (id: string) =>
    request<import('@/types').Usuario>(`/admin/usuarios/${id}/toggle-active`, { method: 'POST' }),
}
