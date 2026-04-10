export interface NavItem {
  label: string
  href: string
  icon: string
  view: string
  badge?: number
  group?: string
}

export const NAV_ITEMS: NavItem[] = [
  // Principal
  { label: 'Dashboard',          href: '/dashboard',                           icon: 'LayoutDashboard',  view: 'dashboard',                    group: 'principal' },
  { label: 'Buses',              href: '/buses',                               icon: 'Bus',              view: 'buses',                        group: 'principal' },

  // Mantenimiento
  { label: 'Preventivo',         href: '/mantenimiento/preventivo',            icon: 'Calendar',         view: 'mantenimiento/preventivo',     group: 'mantenimiento' },
  { label: 'Correctivo',         href: '/mantenimiento/correctivo',            icon: 'Wrench',           view: 'mantenimiento/correctivo',     group: 'mantenimiento' },
  { label: 'Órdenes de Trabajo', href: '/mantenimiento/ordenes-trabajo',       icon: 'ClipboardList',    view: 'mantenimiento/ordenes-trabajo',group: 'mantenimiento' },
  { label: 'Neumáticos',         href: '/neumaticos',                          icon: 'Circle',           view: 'neumaticos',                   group: 'mantenimiento' },

  // Compras & Bodega
  { label: 'Bodega',             href: '/bodega',                              icon: 'Package',          view: 'bodega',                       group: 'compras' },
  { label: 'Requisiciones',      href: '/requisiciones',                       icon: 'ShoppingCart',     view: 'requisiciones',                group: 'compras' },
  { label: 'Órdenes de Compra',  href: '/ordenes-compra',                      icon: 'FileText',         view: 'ordenes-compra',               group: 'compras' },

  // Análisis
  { label: 'Analytics',          href: '/analytics',                           icon: 'BarChart3',        view: 'analytics',                    group: 'analisis' },
  { label: 'Predictivo',         href: '/predictivo',                          icon: 'TrendingUp',       view: 'predictivo',                   group: 'analisis' },

  // Configuración
  { label: 'Maestros',           href: '/maestros',                            icon: 'Settings',         view: 'maestros',                     group: 'config' },
  { label: 'Usuarios',           href: '/admin/usuarios',                      icon: 'Users',            view: 'admin/usuarios',               group: 'config' },
]

export const NAV_GROUPS: Record<string, string> = {
  principal:     '',
  mantenimiento: 'Mantenimiento',
  compras:       'Compras & Bodega',
  analisis:      'Análisis',
  config:        'Configuración',
}
