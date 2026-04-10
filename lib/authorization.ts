import type { UserRol } from '@/types'

interface ViewAccess {
  roles: UserRol[]
}

export const VIEW_ACCESS: Record<string, ViewAccess> = {
  dashboard:              { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'BODEGUERO', 'SUPERVISOR'] },
  buses:                  { roles: ['ADMIN', 'JEFE_TALLER', 'SUPERVISOR'] },
  bodega:                 { roles: ['ADMIN', 'BODEGUERO', 'JEFE_TALLER', 'SUPERVISOR'] },
  'mantenimiento/preventivo': { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'SUPERVISOR'] },
  'mantenimiento/correctivo': { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'SUPERVISOR'] },
  'mantenimiento/ordenes-trabajo': { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'SUPERVISOR'] },
  neumaticos:             { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'SUPERVISOR'] },
  requisiciones:          { roles: ['ADMIN', 'JEFE_TALLER', 'TECNICO', 'BODEGUERO', 'SUPERVISOR'] },
  'ordenes-compra':       { roles: ['ADMIN', 'BODEGUERO', 'SUPERVISOR'] },
  analytics:              { roles: ['ADMIN', 'JEFE_TALLER', 'SUPERVISOR'] },
  maestros:               { roles: ['ADMIN', 'SUPERVISOR'] },
  predictivo:             { roles: ['ADMIN', 'JEFE_TALLER', 'SUPERVISOR'] },
  'admin/usuarios':       { roles: ['ADMIN'] },
}

export function canAccess(view: string, rol: UserRol): boolean {
  return VIEW_ACCESS[view]?.roles.includes(rol) ?? false
}

export function filterNavItems<T extends { view: string }>(items: T[], rol: UserRol): T[] {
  return items.filter((item) => canAccess(item.view, rol))
}
