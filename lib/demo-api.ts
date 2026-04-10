'use client'

import type {
  Actividad,
  AlertaPreventiva,
  AuthUser,
  Bus,
  CostoMensual,
  DashboardStats,
  DetalleOrdenCompra,
  DetalleOT,
  DetalleRequisicion,
  DisponibilidadDia,
  FamiliaRepuesto,
  LecturaMedidor,
  MantenimientoCorrectivo,
  MantenimientoPreventivo,
  MovimientoBodega,
  MovimientoTipo,
  Neumatico,
  OrdenCompra,
  OrdenTrabajo,
  PaginatedResponse,
  PlanPreventivoBus,
  PrediccionFalla,
  PrevEstado,
  Proveedor,
  Repuesto,
  RepuestoUsado,
  Requisicion,
  Usuario,
} from '@/types'

type DemoUserRecord = Usuario & { password: string }

interface DemoDb {
  users: DemoUserRecord[]
  buses: Bus[]
  lecturas: LecturaMedidor[]
  preventivos: MantenimientoPreventivo[]
  correctivos: MantenimientoCorrectivo[]
  ots: OrdenTrabajo[]
  repuestos: Repuesto[]
  movimientos: MovimientoBodega[]
  neumaticos: Neumatico[]
  requisiciones: Requisicion[]
  ordenesCompra: OrdenCompra[]
  proveedores: Proveedor[]
  actividades: Actividad[]
  familias: FamiliaRepuesto[]
  predicciones: PrediccionFalla[]
}

const STORAGE_KEY = 'fleetops-demo-db-v1'
const TOKEN_PREFIX = 'fleetops-demo-token:'

let demoDbCache: DemoDb | null = null

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function seedDate(daysOffset: number) {
  const base = new Date('2026-04-10T12:00:00.000Z')
  base.setUTCDate(base.getUTCDate() + daysOffset)
  return base.toISOString()
}

function busSummary(bus: Bus): Pick<Bus, 'id' | 'codigo' | 'nombre' | 'kmActual'> {
  return { id: bus.id, codigo: bus.codigo, nombre: bus.nombre, kmActual: bus.kmActual }
}

function busBasic(bus: Bus): Pick<Bus, 'id' | 'codigo' | 'nombre'> {
  return { id: bus.id, codigo: bus.codigo, nombre: bus.nombre }
}

function busWithPlate(bus: Bus): Pick<Bus, 'id' | 'codigo' | 'nombre' | 'placa'> {
  return { id: bus.id, codigo: bus.codigo, nombre: bus.nombre, placa: bus.placa }
}

function repuestoSummary(repuesto: Repuesto): Pick<Repuesto, 'id' | 'codigo' | 'nombre'> {
  return { id: repuesto.id, codigo: repuesto.codigo, nombre: repuesto.nombre }
}

function toAuthUser(user: DemoUserRecord): AuthUser {
  return { id: user.id, name: user.nombre, email: user.email, rol: user.rol }
}

function parseBody(options: RequestInit) {
  if (!options.body || typeof options.body !== 'string') return undefined
  return JSON.parse(options.body)
}

function getMethod(options: RequestInit) {
  return (options.method ?? 'GET').toUpperCase()
}

function parsePath(path: string) {
  const [pathname, search = ''] = path.split('?')
  return { pathname, params: new URLSearchParams(search) }
}

function nextId(prefix: string, items: Array<{ id: string }>) {
  const current = items
    .map((item) => Number(item.id.replace(/^\D+/g, '')))
    .filter((value) => Number.isFinite(value))
  const next = (current.length > 0 ? Math.max(...current) : 0) + 1
  return `${prefix}${String(next).padStart(3, '0')}`
}

function nextSequence(items: Array<{ numero: string }>) {
  const current = items
    .map((item) => Number(item.numero))
    .filter((value) => Number.isFinite(value))
  const next = (current.length > 0 ? Math.max(...current) : 0) + 1
  return String(next).padStart(3, '0')
}

function computeDaysRemaining(isoDate: string | null) {
  if (!isoDate) return null
  const diff = new Date(isoDate).getTime() - Date.now()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

function derivePreventivoState(plan: MantenimientoPreventivo, bus: Bus): PrevEstado {
  if (plan.estado === 'COMPLETADO') return 'COMPLETADO'

  const kmRemaining = plan.kmProximoMant - bus.kmActual
  const daysRemaining = computeDaysRemaining(plan.fechaProximoMant)

  if (kmRemaining <= 0 || (daysRemaining !== null && daysRemaining <= 0)) return 'VENCIDO'
  if (kmRemaining <= plan.alertaKm || (daysRemaining !== null && daysRemaining <= plan.alertaDias)) return 'PROXIMO'

  return 'PENDIENTE'
}

function matchesQuery(value: string, query: string) {
  return value.toLowerCase().includes(query.toLowerCase())
}

function paginate<T>(items: T[], params: URLSearchParams, defaultLimit = 25): PaginatedResponse<T> {
  const page = Math.max(1, Number(params.get('page') ?? 1))
  const limit = Math.max(1, Number(params.get('limit') ?? defaultLimit))
  const total = items.length
  const pages = Math.max(1, Math.ceil(total / limit))
  const start = (page - 1) * limit

  return {
    data: items.slice(start, start + limit),
    meta: { total, page, limit, pages },
  }
}

function sortByCreatedAtDesc<T extends { createdAt?: string; updatedAt?: string }>(items: T[]) {
  return [...items].sort((a, b) => {
    const aValue = new Date(a.updatedAt ?? a.createdAt ?? 0).getTime()
    const bValue = new Date(b.updatedAt ?? b.createdAt ?? 0).getTime()
    return bValue - aValue
  })
}

function synchronizeDb(db: DemoDb) {
  db.preventivos = db.preventivos.map((plan) => {
    const bus = db.buses.find((item) => item.id === plan.busId)
    if (!bus) return plan

    return {
      ...plan,
      bus: busSummary(bus),
      kmRestante: plan.kmProximoMant - bus.kmActual,
      diasRestantes: computeDaysRemaining(plan.fechaProximoMant),
      estado: derivePreventivoState(plan, bus),
    }
  })

  db.correctivos = db.correctivos.map((item) => {
    const bus = db.buses.find((busItem) => busItem.id === item.busId)
    return bus ? { ...item, bus: busBasic(bus) } : item
  })

  db.ots = db.ots.map((ot) => {
    const bus = db.buses.find((item) => item.id === ot.busId)
    const costoRepuestos = ot.repuestosUsados.reduce((acc, item) => acc + item.costoTotal, 0)
    const costoManoObra = ot.detalles.reduce((acc, item) => acc + item.costo, 0) || ot.costoManoObra

    return {
      ...ot,
      bus: bus ? busWithPlate(bus) : ot.bus,
      costoManoObra,
      costoRepuestos,
      costoTotal: costoManoObra + costoRepuestos + ot.costoOtros,
    }
  })

  db.movimientos = db.movimientos.map((movimiento) => {
    const repuesto = db.repuestos.find((item) => item.id === movimiento.repuestoId)
    return repuesto ? { ...movimiento, repuesto: repuestoSummary(repuesto) } : movimiento
  })

  db.neumaticos = db.neumaticos.map((item) => {
    const bus = item.busId ? db.buses.find((busItem) => busItem.id === item.busId) ?? null : null
    return { ...item, bus: bus ? busBasic(bus) : null }
  })

  db.requisiciones = db.requisiciones.map((item) => ({
    ...item,
    totalEstimado: item.detalles.reduce(
      (acc, detail) => acc + (detail.precioEstimado ?? 0) * (detail.cantidadAprobada ?? detail.cantidad),
      0
    ),
  }))

  db.ordenesCompra = db.ordenesCompra.map((item) => {
    const proveedor = db.proveedores.find((prov) => prov.id === item.proveedorId)
    const requisicion = item.requisicionId
      ? db.requisiciones.find((req) => req.id === item.requisicionId)
      : null

    return {
      ...item,
      proveedorNombre: proveedor?.nombre ?? item.proveedorNombre,
      requisicionNumero: requisicion?.numero ?? item.requisicionNumero,
      totalOrden: item.detalles.reduce((acc, detail) => acc + detail.cantidad * detail.precioUnitario, 0),
    }
  })

  db.predicciones = db.predicciones.map((prediccion) => {
    const bus = db.buses.find((item) => item.id === prediccion.busId)
    return bus
      ? { ...prediccion, busCodigo: bus.codigo, busNombre: bus.nombre, busModelo: bus.modelo }
      : prediccion
  })

  return db
}

function buildInitialDb(): DemoDb {
  const users: DemoUserRecord[] = [
    {
      id: 'usr001',
      nombre: 'Administrador Demo',
      email: 'admin@metrourbanapp.com',
      rol: 'ADMIN',
      activo: true,
      createdAt: seedDate(-90),
      password: 'demo12345',
    },
    {
      id: 'usr002',
      nombre: 'Paula Supervisor',
      email: 'supervisor@fleetops.demo',
      rol: 'SUPERVISOR',
      activo: true,
      createdAt: seedDate(-60),
      password: 'demo12345',
    },
    {
      id: 'usr003',
      nombre: 'Luis Tecnico',
      email: 'tecnico@fleetops.demo',
      rol: 'TECNICO',
      activo: true,
      createdAt: seedDate(-45),
      password: 'demo12345',
    },
  ]

  const buses: Bus[] = [
    {
      id: 'bus001',
      codigo: 'BUS-101',
      placa: 'ABC-101',
      nombre: 'Unidad Patio Norte',
      marca: 'Volvo',
      modelo: 'B270F',
      anio: 2020,
      tipo: 'BUS_2_EJES',
      estado: 'ACTIVO',
      kmActual: 182340,
      kmUltimoMant: 176000,
      promedioKmDia: 210,
      diasTrabSemana: 6,
      cpKm: null,
      critico: false,
      createdAt: seedDate(-300),
      updatedAt: seedDate(-1),
    },
    {
      id: 'bus002',
      codigo: 'BUS-204',
      placa: 'DEF-204',
      nombre: 'Unidad Taller Central',
      marca: 'Mercedes',
      modelo: 'OH 1626',
      anio: 2019,
      tipo: 'BUS_3_EJES',
      estado: 'EN_MANTENIMIENTO',
      kmActual: 245910,
      kmUltimoMant: 239500,
      promedioKmDia: 195,
      diasTrabSemana: 6,
      cpKm: null,
      critico: true,
      createdAt: seedDate(-420),
      updatedAt: seedDate(0),
    },
    {
      id: 'bus003',
      codigo: 'ART-330',
      placa: 'GHI-330',
      nombre: 'Articulado Troncal 3',
      marca: 'Scania',
      modelo: 'K320',
      anio: 2021,
      tipo: 'ARTICULADO',
      estado: 'ACTIVO',
      kmActual: 310540,
      kmUltimoMant: 304000,
      promedioKmDia: 255,
      diasTrabSemana: 7,
      cpKm: null,
      critico: false,
      createdAt: seedDate(-240),
      updatedAt: seedDate(-2),
    },
  ]

  const actividades: Actividad[] = [
    {
      id: 'act001',
      nombre: 'Cambio de aceite y filtros',
      grupoId: null,
      grupoNombre: 'Motor',
      subgrupoId: null,
      subgrupoNombre: null,
      intervaloKm: 10000,
      intervaloDias: 45,
      descripcion: 'Servicio preventivo estándar del motor',
    },
    {
      id: 'act002',
      nombre: 'Revisión de frenos',
      grupoId: null,
      grupoNombre: 'Seguridad',
      subgrupoId: null,
      subgrupoNombre: null,
      intervaloKm: 8000,
      intervaloDias: 30,
      descripcion: 'Inspección de pastillas, discos y líneas',
    },
    {
      id: 'act003',
      nombre: 'Alineación y neumáticos',
      grupoId: null,
      grupoNombre: 'Rodamiento',
      subgrupoId: null,
      subgrupoNombre: null,
      intervaloKm: 12000,
      intervaloDias: 60,
      descripcion: 'Control de desgaste y calibración',
    },
    {
      id: 'act004',
      nombre: 'Sistema de refrigeración',
      grupoId: null,
      grupoNombre: 'Motor',
      subgrupoId: null,
      subgrupoNombre: null,
      intervaloKm: 15000,
      intervaloDias: 90,
      descripcion: 'Inspección de mangueras y refrigerante',
    },
  ]

  const familias: FamiliaRepuesto[] = [
    {
      id: 'fam001',
      nombre: 'Lubricación',
      subfamilias: [
        { id: 'sub001', familiaId: 'fam001', nombre: 'Filtros' },
        { id: 'sub002', familiaId: 'fam001', nombre: 'Aceites' },
      ],
    },
    {
      id: 'fam002',
      nombre: 'Frenos',
      subfamilias: [
        { id: 'sub003', familiaId: 'fam002', nombre: 'Pastillas' },
        { id: 'sub004', familiaId: 'fam002', nombre: 'Discos' },
      ],
    },
  ]

  const proveedores: Proveedor[] = [
    {
      id: 'prov001',
      nombre: 'Autopartes Andinas',
      rut: '900123456-7',
      contacto: 'Camila Rojas',
      email: 'ventas@autopartesandinas.demo',
      telefono: '+57 300 555 0101',
      activo: true,
    },
    {
      id: 'prov002',
      nombre: 'Motores del Caribe',
      rut: '901234567-8',
      contacto: 'Jorge Silva',
      email: 'compras@motorescaribe.demo',
      telefono: '+57 300 555 0102',
      activo: true,
    },
  ]

  const repuestos: Repuesto[] = [
    {
      id: 'rep001',
      codigo: 'REP-001',
      nombre: 'Filtro de aceite',
      descripcion: 'Filtro premium para motor diésel',
      marca: 'FleetParts',
      familiaId: 'fam001',
      familiaNombre: 'Lubricación',
      subfamiliaId: 'sub001',
      subfamiliaNombre: 'Filtros',
      unidad: 'UN',
      stockActual: 18,
      stockMinimo: 10,
      stockMaximo: 40,
      ubicacion: 'A-01',
      precioUnitario: 54000,
      critico: false,
    },
    {
      id: 'rep002',
      codigo: 'REP-014',
      nombre: 'Pastilla de freno',
      descripcion: 'Juego delantero',
      marca: 'BrakePro',
      familiaId: 'fam002',
      familiaNombre: 'Frenos',
      subfamiliaId: 'sub003',
      subfamiliaNombre: 'Pastillas',
      unidad: 'KIT',
      stockActual: 6,
      stockMinimo: 8,
      stockMaximo: 20,
      ubicacion: 'B-04',
      precioUnitario: 185000,
      critico: true,
    },
    {
      id: 'rep003',
      codigo: 'REP-031',
      nombre: 'Kit de correas',
      descripcion: 'Correa principal y auxiliar',
      marca: 'PowerDrive',
      familiaId: null,
      familiaNombre: null,
      subfamiliaId: null,
      subfamiliaNombre: null,
      unidad: 'KIT',
      stockActual: 4,
      stockMinimo: 3,
      stockMaximo: 8,
      ubicacion: 'C-02',
      precioUnitario: 320000,
      critico: false,
    },
    {
      id: 'rep004',
      codigo: 'REP-088',
      nombre: 'Refrigerante',
      descripcion: 'Galón 50/50',
      marca: 'CoolMax',
      familiaId: 'fam001',
      familiaNombre: 'Lubricación',
      subfamiliaId: 'sub002',
      subfamiliaNombre: 'Aceites',
      unidad: 'GL',
      stockActual: 12,
      stockMinimo: 5,
      stockMaximo: 24,
      ubicacion: 'A-03',
      precioUnitario: 42000,
      critico: false,
    },
  ]

  const lecturas: LecturaMedidor[] = [
    { id: 'lec001', busId: 'bus001', km: 181950, fecha: seedDate(-3), notas: 'Ruta normal' },
    { id: 'lec002', busId: 'bus001', km: 182340, fecha: seedDate(-1), notas: 'Cierre semanal' },
    { id: 'lec003', busId: 'bus002', km: 245400, fecha: seedDate(-5), notas: 'Ingreso a taller' },
    { id: 'lec004', busId: 'bus002', km: 245910, fecha: seedDate(0), notas: 'Diagnóstico inicial' },
    { id: 'lec005', busId: 'bus003', km: 309800, fecha: seedDate(-4), notas: 'Operación troncal' },
    { id: 'lec006', busId: 'bus003', km: 310540, fecha: seedDate(-1), notas: 'Fin de turno' },
  ]

  const preventivos: MantenimientoPreventivo[] = [
    {
      id: 'prev001',
      busId: 'bus001',
      bus: busSummary(buses[0]),
      actividadId: 'act001',
      actividadNombre: 'Cambio de aceite y filtros',
      nombre: 'Cambio de aceite 10K',
      intervaloKm: 10000,
      intervaloDias: 45,
      kmProximoMant: 183200,
      fechaProximoMant: seedDate(6),
      alertaKm: 1500,
      alertaDias: 7,
      estado: 'PROXIMO',
      kmRestante: 860,
      diasRestantes: 6,
      otId: null,
      createdAt: seedDate(-30),
    },
    {
      id: 'prev002',
      busId: 'bus002',
      bus: busSummary(buses[1]),
      actividadId: 'act002',
      actividadNombre: 'Revisión de frenos',
      nombre: 'Inspección general de frenos',
      intervaloKm: 8000,
      intervaloDias: 30,
      kmProximoMant: 244000,
      fechaProximoMant: seedDate(-2),
      alertaKm: 1200,
      alertaDias: 5,
      estado: 'VENCIDO',
      kmRestante: -1910,
      diasRestantes: -2,
      otId: 'ot001',
      createdAt: seedDate(-28),
    },
    {
      id: 'prev003',
      busId: 'bus003',
      bus: busSummary(buses[2]),
      actividadId: 'act003',
      actividadNombre: 'Alineación y neumáticos',
      nombre: 'Control de desgaste de neumáticos',
      intervaloKm: 12000,
      intervaloDias: 60,
      kmProximoMant: 312200,
      fechaProximoMant: seedDate(9),
      alertaKm: 2000,
      alertaDias: 10,
      estado: 'PROXIMO',
      kmRestante: 1660,
      diasRestantes: 9,
      otId: null,
      createdAt: seedDate(-20),
    },
    {
      id: 'prev004',
      busId: 'bus003',
      bus: busSummary(buses[2]),
      actividadId: 'act004',
      actividadNombre: 'Sistema de refrigeración',
      nombre: 'Revisión de refrigeración',
      intervaloKm: 15000,
      intervaloDias: 90,
      kmProximoMant: 304000,
      fechaProximoMant: seedDate(-25),
      alertaKm: 2000,
      alertaDias: 7,
      estado: 'COMPLETADO',
      kmRestante: -6540,
      diasRestantes: -25,
      otId: 'ot002',
      createdAt: seedDate(-100),
    },
  ]

  const correctivos: MantenimientoCorrectivo[] = [
    {
      id: 'corr001',
      busId: 'bus002',
      bus: busBasic(buses[1]),
      descripcion: 'Fuga en sistema neumático y desgaste irregular de frenos',
      fechaIngreso: seedDate(-2),
      fechaSalida: null,
      tecnicoId: 'usr003',
      notas: 'Queda pendiente cambio de juego completo',
      createdAt: seedDate(-2),
    },
  ]

  const ots: OrdenTrabajo[] = [
    {
      id: 'ot001',
      numero: '045',
      busId: 'bus002',
      bus: busWithPlate(buses[1]),
      tipo: 'CORRECTIVO',
      estado: 'EN_PROCESO',
      prioridad: 'ALTA',
      titulo: 'Frenos con desgaste prematuro',
      descripcion: 'Revisión integral del sistema de frenos delanteros',
      tecnicoId: 'usr003',
      tecnicoNombre: 'Luis Tecnico',
      kmInicio: 245910,
      kmFin: null,
      costoManoObra: 280000,
      costoRepuestos: 185000,
      costoOtros: 30000,
      costoTotal: 495000,
      fechaAbierta: seedDate(-2),
      fechaCierre: null,
      detalles: [
        {
          id: 'det001',
          otId: 'ot001',
          descripcion: 'Desmonte e inspección del tren delantero',
          tecnico: 'Luis Tecnico',
          horaInicio: seedDate(-2),
          horaFin: seedDate(-2),
          costo: 120000,
        },
        {
          id: 'det002',
          otId: 'ot001',
          descripcion: 'Cambio de pastillas y purga del sistema',
          tecnico: 'Luis Tecnico',
          horaInicio: seedDate(-1),
          horaFin: seedDate(-1),
          costo: 160000,
        },
      ],
      repuestosUsados: [
        {
          id: 'ru001',
          otId: 'ot001',
          repuestoId: 'rep002',
          repuestoNombre: 'Pastilla de freno',
          repuestoCodigo: 'REP-014',
          cantidad: 1,
          costoUnitario: 185000,
          costoTotal: 185000,
        },
      ],
    },
    {
      id: 'ot002',
      numero: '046',
      busId: 'bus003',
      bus: busWithPlate(buses[2]),
      tipo: 'PREVENTIVO',
      estado: 'CERRADA',
      prioridad: 'NORMAL',
      titulo: 'Revisión de refrigeración programada',
      descripcion: 'Cambio preventivo de refrigerante y chequeo de mangueras',
      tecnicoId: 'usr003',
      tecnicoNombre: 'Luis Tecnico',
      kmInicio: 304000,
      kmFin: 304120,
      costoManoObra: 160000,
      costoRepuestos: 84000,
      costoOtros: 0,
      costoTotal: 244000,
      fechaAbierta: seedDate(-24),
      fechaCierre: seedDate(-23),
      detalles: [
        {
          id: 'det003',
          otId: 'ot002',
          descripcion: 'Drenado y recarga del sistema',
          tecnico: 'Luis Tecnico',
          horaInicio: seedDate(-24),
          horaFin: seedDate(-24),
          costo: 160000,
        },
      ],
      repuestosUsados: [
        {
          id: 'ru002',
          otId: 'ot002',
          repuestoId: 'rep004',
          repuestoNombre: 'Refrigerante',
          repuestoCodigo: 'REP-088',
          cantidad: 2,
          costoUnitario: 42000,
          costoTotal: 84000,
        },
      ],
    },
  ]

  const movimientos: MovimientoBodega[] = [
    {
      id: 'mov001',
      repuestoId: 'rep001',
      repuesto: repuestoSummary(repuestos[0]),
      tipo: 'ENTRADA',
      cantidad: 20,
      stockAntes: 0,
      stockDespues: 20,
      otId: null,
      otNumero: null,
      notas: 'Compra inicial de stock demo',
      usuarioNombre: 'Administrador Demo',
      createdAt: seedDate(-40),
    },
    {
      id: 'mov002',
      repuestoId: 'rep002',
      repuesto: repuestoSummary(repuestos[1]),
      tipo: 'SALIDA',
      cantidad: 1,
      stockAntes: 7,
      stockDespues: 6,
      otId: 'ot001',
      otNumero: '045',
      notas: 'Uso en orden de trabajo',
      usuarioNombre: 'Luis Tecnico',
      createdAt: seedDate(-1),
    },
    {
      id: 'mov003',
      repuestoId: 'rep004',
      repuesto: repuestoSummary(repuestos[3]),
      tipo: 'SALIDA',
      cantidad: 2,
      stockAntes: 14,
      stockDespues: 12,
      otId: 'ot002',
      otNumero: '046',
      notas: 'Preventivo refrigeración',
      usuarioNombre: 'Luis Tecnico',
      createdAt: seedDate(-23),
    },
  ]

  const neumaticos: Neumatico[] = [
    {
      id: 'neu001',
      serie: 'N-ART-001',
      marca: 'Michelin',
      modelo: 'X Multi',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 11,
      kmTotales: 42000,
      posicion: 'FL',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-80),
      createdAt: seedDate(-120),
    },
    {
      id: 'neu002',
      serie: 'N-ART-002',
      marca: 'Michelin',
      modelo: 'X Multi',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 10,
      kmTotales: 42000,
      posicion: 'FR',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-80),
      createdAt: seedDate(-120),
    },
    {
      id: 'neu003',
      serie: 'N-ART-003',
      marca: 'Goodyear',
      modelo: 'UrbanMax',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 8,
      kmTotales: 39000,
      posicion: 'MRL',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-75),
      createdAt: seedDate(-120),
    },
    {
      id: 'neu004',
      serie: 'N-ART-004',
      marca: 'Goodyear',
      modelo: 'UrbanMax',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 7,
      kmTotales: 39000,
      posicion: 'MRR',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-75),
      createdAt: seedDate(-120),
    },
    {
      id: 'neu005',
      serie: 'N-ART-005',
      marca: 'Bridgestone',
      modelo: 'Transit',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 5,
      kmTotales: 51000,
      posicion: 'RRL',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-120),
      createdAt: seedDate(-160),
    },
    {
      id: 'neu006',
      serie: 'N-ART-006',
      marca: 'Bridgestone',
      modelo: 'Transit',
      dimensiones: '295/80 R22.5',
      estado: 'INSTALADO',
      desgaste: 4,
      kmTotales: 51000,
      posicion: 'RRR',
      busId: 'bus003',
      bus: busBasic(buses[2]),
      instaladoEn: seedDate(-120),
      createdAt: seedDate(-160),
    },
    {
      id: 'neu007',
      serie: 'N-RES-007',
      marca: 'Pirelli',
      modelo: 'TR85',
      dimensiones: '295/80 R22.5',
      estado: 'NUEVO',
      desgaste: 16,
      kmTotales: 0,
      posicion: null,
      busId: null,
      bus: null,
      instaladoEn: null,
      createdAt: seedDate(-10),
    },
  ]

  const requisiciones: Requisicion[] = [
    {
      id: 'req001',
      numero: '051',
      titulo: 'Repuestos para OT de frenos',
      estado: 'ENVIADA',
      solicitanteNombre: 'Luis Tecnico',
      otId: 'ot001',
      otNumero: '045',
      motivoRechazo: null,
      notas: 'Se requiere compra urgente para salida a operación',
      detalles: [
        {
          id: 'reqd001',
          repuestoId: 'rep002',
          repuestoCodigo: 'REP-014',
          repuestoNombre: 'Pastilla de freno',
          cantidad: 2,
          cantidadAprobada: null,
          precioEstimado: 185000,
        },
      ],
      totalEstimado: 370000,
      createdAt: seedDate(-1),
      updatedAt: seedDate(-1),
    },
    {
      id: 'req002',
      numero: '052',
      titulo: 'Compra de consumibles de mantenimiento',
      estado: 'APROBADA',
      solicitanteNombre: 'Paula Supervisor',
      otId: null,
      otNumero: null,
      motivoRechazo: null,
      notas: 'Abastecimiento para la próxima semana',
      detalles: [
        {
          id: 'reqd002',
          repuestoId: 'rep001',
          repuestoCodigo: 'REP-001',
          repuestoNombre: 'Filtro de aceite',
          cantidad: 6,
          cantidadAprobada: 6,
          precioEstimado: 54000,
        },
        {
          id: 'reqd003',
          repuestoId: 'rep004',
          repuestoCodigo: 'REP-088',
          repuestoNombre: 'Refrigerante',
          cantidad: 8,
          cantidadAprobada: 8,
          precioEstimado: 42000,
        },
      ],
      totalEstimado: 660000,
      createdAt: seedDate(-8),
      updatedAt: seedDate(-6),
    },
  ]

  const ordenesCompra: OrdenCompra[] = [
    {
      id: 'oc001',
      numero: '024',
      estado: 'CONFIRMADA',
      proveedorId: 'prov001',
      proveedorNombre: 'Autopartes Andinas',
      requisicionId: 'req002',
      requisicionNumero: '052',
      fechaEntregaEsperada: seedDate(4),
      detalles: [
        {
          id: 'ocd001',
          repuestoId: 'rep001',
          repuestoCodigo: 'REP-001',
          repuestoNombre: 'Filtro de aceite',
          cantidad: 6,
          cantidadRecibida: 0,
          precioUnitario: 52000,
          subtotal: 312000,
        },
        {
          id: 'ocd002',
          repuestoId: 'rep004',
          repuestoCodigo: 'REP-088',
          repuestoNombre: 'Refrigerante',
          cantidad: 8,
          cantidadRecibida: 0,
          precioUnitario: 40000,
          subtotal: 320000,
        },
      ],
      totalOrden: 632000,
      notas: 'Entrega en taller central',
      createdAt: seedDate(-5),
      updatedAt: seedDate(-2),
    },
  ]

  const predicciones: PrediccionFalla[] = [
    {
      busId: 'bus002',
      busCodigo: 'BUS-204',
      busNombre: 'Unidad Taller Central',
      busModelo: 'OH 1626',
      probabilidad: 0.87,
      diasRestantes: 5,
      kmRestantes: 900,
      ultimaOT: '045',
      sistema: 'Frenos',
      factor: 'Desgaste irregular y últimas alertas vencidas',
    },
    {
      busId: 'bus001',
      busCodigo: 'BUS-101',
      busNombre: 'Unidad Patio Norte',
      busModelo: 'B270F',
      probabilidad: 0.62,
      diasRestantes: 12,
      kmRestantes: 1800,
      ultimaOT: '041',
      sistema: 'Lubricación',
      factor: 'Próximo servicio por kilometraje',
    },
  ]

  return synchronizeDb({
    users,
    buses,
    lecturas,
    preventivos,
    correctivos,
    ots,
    repuestos,
    movimientos,
    neumaticos,
    requisiciones,
    ordenesCompra,
    proveedores,
    actividades,
    familias,
    predicciones,
  })
}

function getDb() {
  if (demoDbCache) return demoDbCache

  if (typeof window === 'undefined') {
    demoDbCache = buildInitialDb()
    return demoDbCache
  }

  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored) {
    demoDbCache = synchronizeDb(JSON.parse(stored) as DemoDb)
    return demoDbCache
  }

  demoDbCache = buildInitialDb()
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demoDbCache))
  return demoDbCache
}

function saveDb(db: DemoDb) {
  demoDbCache = synchronizeDb(db)
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demoDbCache))
  }
  return demoDbCache
}

function requireUser(token: string | null, db: DemoDb) {
  if (!token?.startsWith(TOKEN_PREFIX)) throw new Error('Sesión expirada')

  const userId = token.replace(TOKEN_PREFIX, '')
  const user = db.users.find((item) => item.id === userId && item.activo)

  if (!user) throw new Error('Sesión expirada')
  return user
}

function getAlertasPreventivo(db: DemoDb): AlertaPreventiva[] {
  return db.preventivos
    .filter((plan) => plan.estado === 'PROXIMO' || plan.estado === 'VENCIDO')
    .map((plan) => ({
      id: plan.id,
      busId: plan.busId,
      busCodigo: plan.bus.codigo,
      busNombre: plan.bus.nombre,
      planNombre: plan.nombre,
      kmRestante: plan.kmRestante,
      estado: plan.estado,
      kmProximoMant: plan.kmProximoMant,
      kmActual: plan.bus.kmActual,
    }))
    .sort((a, b) => a.kmRestante - b.kmRestante)
}

function getDashboardStats(db: DemoDb): DashboardStats {
  const flotaTotal = db.buses.length
  const flotaOperativa = db.buses.filter((bus) => bus.estado === 'ACTIVO').length
  const flotaMantenimiento = db.buses.filter((bus) => bus.estado === 'EN_MANTENIMIENTO').length
  const otsAbiertas = db.ots.filter((ot) => ot.estado !== 'CERRADA' && ot.estado !== 'ANULADA').length
  const stockCritico = db.repuestos.filter((item) => item.stockActual <= item.stockMinimo).length
  const costoMensual = db.ots.reduce((acc, item) => acc + item.costoTotal, 0)
  const disponibilidad = Math.round((flotaOperativa / Math.max(flotaTotal, 1)) * 100)

  return {
    flotaTotal,
    flotaOperativa,
    flotaMantenimiento,
    otsAbiertas,
    stockCritico,
    costoMensual,
    disponibilidad,
    alertasPreventivo: getAlertasPreventivo(db).length,
  }
}

function getDisponibilidad(db: DemoDb, dias: number): DisponibilidadDia[] {
  const total = Math.max(db.buses.length, 1)

  return Array.from({ length: dias }).map((_, index) => {
    const offset = dias - index - 1
    const operativos = Math.max(total - (offset % 5 === 0 ? 1 : 0), total - 1)

    return {
      fecha: seedDate(-offset),
      porcentaje: Math.round((operativos / total) * 100),
      operativos,
      total,
    }
  })
}

function getCostos(db: DemoDb, meses: number): CostoMensual[] {
  return Array.from({ length: meses }).map((_, index) => {
    const monthOffset = meses - index - 1
    const date = new Date('2026-04-01T00:00:00.000Z')
    date.setUTCMonth(date.getUTCMonth() - monthOffset)

    const preventivo = 320000 + index * 25000
    const correctivo = 280000 + index * 35000
    const repuestos = 210000 + index * 30000

    return {
      mes: date.toISOString(),
      preventivo,
      correctivo,
      repuestos,
      total: preventivo + correctivo + repuestos + db.ots.length * 5000,
    }
  })
}

function asMovimientoTipo(tipo: string, cantidad: number): MovimientoTipo {
  if (tipo === 'ENTRADA') return 'ENTRADA'
  if (tipo === 'SALIDA') return 'SALIDA'
  if (tipo === 'TRANSFERENCIA') return 'TRANSFERENCIA'
  return cantidad >= 0 ? 'AJUSTE_POSITIVO' : 'AJUSTE_NEGATIVO'
}

export async function handleDemoRequest<T>(path: string, options: RequestInit = {}, token: string | null) {
  const method = getMethod(options)
  const body = parseBody(options)
  const { pathname, params } = parsePath(path)
  const db = getDb()

  if (pathname === '/auth/login' && method === 'POST') {
    const loginEmail = String(body?.email ?? '').toLowerCase()
    const selectedUser =
      db.users.find((item) => item.email.toLowerCase() === loginEmail && item.activo) ??
      db.users.find((item) => item.rol === 'ADMIN')!

    return {
      token: `${TOKEN_PREFIX}${selectedUser.id}`,
      user: toAuthUser(selectedUser),
    } as T
  }

  if (pathname === '/auth/me' && method === 'GET') {
    return toAuthUser(requireUser(token, db)) as T
  }

  const currentUser = requireUser(token, db)

  if (pathname === '/dashboard/stats' && method === 'GET') {
    return getDashboardStats(db) as T
  }

  if (pathname === '/dashboard/alertas-preventivo' && method === 'GET') {
    return getAlertasPreventivo(db) as T
  }

  if (pathname === '/dashboard/disponibilidad' && method === 'GET') {
    const dias = Number(params.get('dias') ?? 14)
    return getDisponibilidad(db, dias) as T
  }

  if (pathname === '/dashboard/costos' && method === 'GET') {
    const meses = Number(params.get('meses') ?? 6)
    return getCostos(db, meses) as T
  }

  if (pathname === '/predictivo' && method === 'GET') {
    return clone(db.predicciones) as T
  }

  if (pathname === '/maestros/proveedores' && method === 'GET') {
    return clone(db.proveedores) as T
  }

  if (pathname === '/maestros/proveedores' && method === 'POST') {
    const proveedor: Proveedor = {
      id: nextId('prov', db.proveedores),
      nombre: String(body?.nombre ?? 'Proveedor demo'),
      rut: body?.rut ?? null,
      contacto: body?.contacto ?? null,
      email: body?.email ?? null,
      telefono: body?.telefono ?? null,
      activo: true,
    }

    db.proveedores.unshift(proveedor)
    saveDb(db)
    return clone(proveedor) as T
  }

  const proveedorMatch = pathname.match(/^\/maestros\/proveedores\/([^/]+)$/)
  if (proveedorMatch && method === 'PUT') {
    const proveedor = db.proveedores.find((item) => item.id === proveedorMatch[1])
    if (!proveedor) throw new Error('Proveedor no encontrado')

    Object.assign(proveedor, body)
    saveDb(db)
    return clone(proveedor) as T
  }

  if (pathname === '/maestros/actividades' && method === 'GET') {
    return clone(db.actividades) as T
  }

  if (pathname === '/maestros/actividades' && method === 'POST') {
    const actividad: Actividad = {
      id: nextId('act', db.actividades),
      nombre: String(body?.nombre ?? 'Actividad demo'),
      grupoId: body?.grupoId ?? null,
      grupoNombre: body?.grupoNombre ?? null,
      subgrupoId: body?.subgrupoId ?? null,
      subgrupoNombre: body?.subgrupoNombre ?? null,
      intervaloKm: body?.intervaloKm ?? null,
      intervaloDias: body?.intervaloDias ?? null,
      descripcion: body?.descripcion ?? null,
    }

    db.actividades.unshift(actividad)
    saveDb(db)
    return clone(actividad) as T
  }

  if (pathname === '/maestros/familias' && method === 'GET') {
    return clone(db.familias) as T
  }

  if (pathname === '/admin/usuarios' && method === 'GET') {
    return clone(
      db.users.map((user) => ({
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        activo: user.activo,
        createdAt: user.createdAt,
      }))
    ) as T
  }

  if (pathname === '/admin/usuarios' && method === 'POST') {
    const usuario: DemoUserRecord = {
      id: nextId('usr', db.users),
      nombre: String(body?.nombre ?? 'Usuario demo'),
      email: String(body?.email ?? `demo${db.users.length + 1}@fleetops.demo`),
      rol: body?.rol ?? 'TECNICO',
      activo: true,
      createdAt: new Date().toISOString(),
      password: String(body?.password ?? 'demo12345'),
    }

    db.users.unshift(usuario)
    saveDb(db)
    const safeUser = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
      createdAt: usuario.createdAt,
    }
    return clone(safeUser) as T
  }

  const usuarioUpdateMatch = pathname.match(/^\/admin\/usuarios\/([^/]+)$/)
  if (usuarioUpdateMatch && method === 'PUT') {
    const usuario = db.users.find((item) => item.id === usuarioUpdateMatch[1])
    if (!usuario) throw new Error('Usuario no encontrado')

    Object.assign(usuario, body)
    saveDb(db)
    const safeUser = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
      createdAt: usuario.createdAt,
    }
    return clone(safeUser) as T
  }

  const usuarioToggleMatch = pathname.match(/^\/admin\/usuarios\/([^/]+)\/toggle-active$/)
  if (usuarioToggleMatch && method === 'POST') {
    const usuario = db.users.find((item) => item.id === usuarioToggleMatch[1])
    if (!usuario) throw new Error('Usuario no encontrado')

    usuario.activo = !usuario.activo
    saveDb(db)
    const safeUser = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
      createdAt: usuario.createdAt,
    }
    return clone(safeUser) as T
  }

  if (pathname === '/buses' && method === 'GET') {
    const q = params.get('q')?.trim()
    const estado = params.get('estado')

    const filtered = db.buses.filter((bus) => {
      if (estado && bus.estado !== estado) return false
      if (!q) return true

      const haystack = [bus.codigo, bus.nombre, bus.placa, bus.marca, bus.modelo].join(' ')
      return matchesQuery(haystack, q)
    })

    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/buses' && method === 'POST') {
    const timestamp = new Date().toISOString()
    const newBus: Bus = {
      id: nextId('bus', db.buses),
      codigo: String(body?.codigo ?? `BUS-${db.buses.length + 100}`),
      placa: String(body?.placa ?? `DEM-${db.buses.length + 100}`),
      nombre: String(body?.nombre ?? 'Nuevo bus demo'),
      marca: String(body?.marca ?? 'Marca demo'),
      modelo: String(body?.modelo ?? 'Modelo demo'),
      anio: Number(body?.anio ?? 2024),
      tipo: body?.tipo ?? 'BUS_2_EJES',
      estado: body?.estado ?? 'ACTIVO',
      kmActual: Number(body?.kmActual ?? 0),
      kmUltimoMant: body?.kmUltimoMant ?? null,
      promedioKmDia: body?.promedioKmDia ?? null,
      diasTrabSemana: Number(body?.diasTrabSemana ?? 6),
      cpKm: body?.cpKm ?? null,
      critico: Boolean(body?.critico ?? false),
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    db.buses.unshift(newBus)
    saveDb(db)
    return clone(newBus) as T
  }

  const busKmMatch = pathname.match(/^\/buses\/([^/]+)\/km$/)
  if (busKmMatch && method === 'POST') {
    const bus = db.buses.find((item) => item.id === busKmMatch[1])
    if (!bus) throw new Error('Bus no encontrado')

    const previousStates = new Map(
      db.preventivos
        .filter((plan) => plan.busId === bus.id)
        .map((plan) => [plan.id, plan.estado])
    )

    const lectura: LecturaMedidor = {
      id: nextId('lec', db.lecturas),
      busId: bus.id,
      km: Number(body?.km ?? bus.kmActual),
      fecha: body?.fecha ? new Date(body.fecha).toISOString() : new Date().toISOString(),
      notas: body?.notas ?? null,
    }

    bus.kmActual = lectura.km
    bus.updatedAt = new Date().toISOString()
    db.lecturas.unshift(lectura)

    saveDb(db)

    const alertasDisparadas = getAlertasPreventivo(db).filter((alerta) => {
      const previousState = previousStates.get(alerta.id)
      return previousState !== alerta.estado
    })

    return { lectura, alertasDisparadas } as T
  }

  const busMatch = pathname.match(/^\/buses\/([^/]+)$/)
  if (busMatch && method === 'GET') {
    const bus = db.buses.find((item) => item.id === busMatch[1])
    if (!bus) throw new Error('Bus no encontrado')

    const lecturas = [...db.lecturas]
      .filter((item) => item.busId === bus.id)
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

    const planes: PlanPreventivoBus[] = db.preventivos
      .filter((item) => item.busId === bus.id)
      .map((item) => ({
        id: item.id,
        busId: item.busId,
        actividadId: item.actividadId,
        actividadNombre: item.actividadNombre ?? item.nombre,
        nombre: item.nombre,
        intervaloKm: item.intervaloKm,
        intervaloDias: item.intervaloDias,
        kmProximoMant: item.kmProximoMant,
        fechaProximoMant: item.fechaProximoMant,
        alertaKm: item.alertaKm,
        alertaDias: item.alertaDias,
        estado: item.estado,
      }))

    return { ...clone(bus), lecturas: lecturas.slice(0, 10), planes } as T
  }

  if (busMatch && method === 'PUT') {
    const bus = db.buses.find((item) => item.id === busMatch[1])
    if (!bus) throw new Error('Bus no encontrado')

    Object.assign(bus, body, { updatedAt: new Date().toISOString() })
    saveDb(db)
    return clone(bus) as T
  }

  if (busMatch && method === 'DELETE') {
    db.buses = db.buses.filter((item) => item.id !== busMatch[1])
    saveDb(db)
    return undefined as T
  }

  if (pathname === '/mantenimiento/preventivo' && method === 'GET') {
    const estado = params.get('estado')
    const busId = params.get('busId')

    const filtered = db.preventivos.filter((plan) => {
      if (estado && plan.estado !== estado) return false
      if (busId && plan.busId !== busId) return false
      return true
    })

    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/mantenimiento/preventivo' && method === 'POST') {
    const bus = db.buses.find((item) => item.id === body?.busId)
    if (!bus) throw new Error('Bus no encontrado')

    const actividad = db.actividades.find((item) => item.id === body?.actividadId)
    const plan: MantenimientoPreventivo = {
      id: nextId('prev', db.preventivos),
      busId: bus.id,
      bus: busSummary(bus),
      actividadId: body?.actividadId ?? null,
      actividadNombre: actividad?.nombre ?? body?.actividadNombre ?? null,
      nombre: String(body?.nombre ?? actividad?.nombre ?? 'Plan demo'),
      intervaloKm: body?.intervaloKm ?? actividad?.intervaloKm ?? null,
      intervaloDias: body?.intervaloDias ?? actividad?.intervaloDias ?? null,
      kmProximoMant: Number(body?.kmProximoMant ?? bus.kmActual + (actividad?.intervaloKm ?? 5000)),
      fechaProximoMant: body?.fechaProximoMant
        ? new Date(body.fechaProximoMant).toISOString()
        : actividad?.intervaloDias
          ? seedDate(actividad.intervaloDias)
          : null,
      alertaKm: Number(body?.alertaKm ?? 1000),
      alertaDias: Number(body?.alertaDias ?? 7),
      estado: 'PENDIENTE',
      kmRestante: 0,
      diasRestantes: null,
      otId: null,
      createdAt: new Date().toISOString(),
    }

    db.preventivos.unshift(plan)
    saveDb(db)
    return clone(db.preventivos.find((item) => item.id === plan.id)!) as T
  }

  const preventivoCompleteMatch = pathname.match(/^\/mantenimiento\/preventivo\/([^/]+)\/completar$/)
  if (preventivoCompleteMatch && method === 'POST') {
    const plan = db.preventivos.find((item) => item.id === preventivoCompleteMatch[1])
    if (!plan) throw new Error('Plan no encontrado')

    plan.estado = 'COMPLETADO'
    const bus = db.buses.find((item) => item.id === plan.busId)
    if (bus) {
      bus.kmUltimoMant = bus.kmActual
      bus.updatedAt = new Date().toISOString()
    }

    saveDb(db)
    return clone(db.preventivos.find((item) => item.id === plan.id)!) as T
  }

  const preventivoMatch = pathname.match(/^\/mantenimiento\/preventivo\/([^/]+)$/)
  if (preventivoMatch && method === 'GET') {
    const plan = db.preventivos.find((item) => item.id === preventivoMatch[1])
    if (!plan) throw new Error('Plan no encontrado')
    return clone(plan) as T
  }

  if (preventivoMatch && method === 'PUT') {
    const plan = db.preventivos.find((item) => item.id === preventivoMatch[1])
    if (!plan) throw new Error('Plan no encontrado')

    Object.assign(plan, body)
    saveDb(db)
    return clone(db.preventivos.find((item) => item.id === plan.id)!) as T
  }

  if (pathname === '/mantenimiento/correctivo' && method === 'GET') {
    const busId = params.get('busId')
    const filtered = db.correctivos.filter((item) => !busId || item.busId === busId)
    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/mantenimiento/correctivo' && method === 'POST') {
    const bus = db.buses.find((item) => item.id === body?.busId)
    if (!bus) throw new Error('Bus no encontrado')

    const item: MantenimientoCorrectivo = {
      id: nextId('corr', db.correctivos),
      busId: bus.id,
      bus: busBasic(bus),
      descripcion: String(body?.descripcion ?? 'Incidencia demo'),
      fechaIngreso: new Date().toISOString(),
      fechaSalida: null,
      tecnicoId: body?.tecnicoId ?? currentUser.id,
      notas: body?.notas ?? null,
      createdAt: new Date().toISOString(),
    }

    db.correctivos.unshift(item)
    saveDb(db)
    return clone(item) as T
  }

  const correctivoMatch = pathname.match(/^\/mantenimiento\/correctivo\/([^/]+)$/)
  if (correctivoMatch && method === 'GET') {
    const item = db.correctivos.find((entry) => entry.id === correctivoMatch[1])
    if (!item) throw new Error('Registro correctivo no encontrado')
    return clone(item) as T
  }

  if (pathname === '/mantenimiento/ordenes-trabajo' && method === 'GET') {
    const estado = params.get('estado')
    const tipo = params.get('tipo')
    const busId = params.get('busId')

    const filtered = db.ots.filter((ot) => {
      if (estado && ot.estado !== estado) return false
      if (tipo && ot.tipo !== tipo) return false
      if (busId && ot.busId !== busId) return false
      return true
    })

    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/mantenimiento/ordenes-trabajo' && method === 'POST') {
    const bus = db.buses.find((item) => item.id === body?.busId)
    if (!bus) throw new Error('Bus no encontrado')

    const ot: OrdenTrabajo = {
      id: nextId('ot', db.ots),
      numero: nextSequence(db.ots),
      busId: bus.id,
      bus: busWithPlate(bus),
      tipo: body?.tipo ?? 'CORRECTIVO',
      estado: 'ABIERTA',
      prioridad: body?.prioridad ?? 'NORMAL',
      titulo: String(body?.titulo ?? 'OT demo'),
      descripcion: body?.descripcion ?? null,
      tecnicoId: currentUser.id,
      tecnicoNombre: body?.tecnicoNombre ?? currentUser.nombre,
      kmInicio: body?.kmInicio ?? bus.kmActual,
      kmFin: null,
      costoManoObra: 0,
      costoRepuestos: 0,
      costoOtros: 0,
      costoTotal: 0,
      fechaAbierta: new Date().toISOString(),
      fechaCierre: null,
      detalles: [],
      repuestosUsados: [],
    }

    db.ots.unshift(ot)
    saveDb(db)
    return clone(ot) as T
  }

  const otDetalleMatch = pathname.match(/^\/mantenimiento\/ordenes-trabajo\/([^/]+)\/detalles$/)
  if (otDetalleMatch && method === 'POST') {
    const ot = db.ots.find((item) => item.id === otDetalleMatch[1])
    if (!ot) throw new Error('OT no encontrada')

    const detalle: DetalleOT = {
      id: nextId('det', ot.detalles),
      otId: ot.id,
      descripcion: String(body?.descripcion ?? 'Actividad demo'),
      tecnico: body?.tecnico ?? currentUser.nombre,
      horaInicio: body?.horaInicio ?? new Date().toISOString(),
      horaFin: body?.horaFin ?? null,
      costo: Number(body?.costo ?? 0),
    }

    ot.detalles.push(detalle)
    saveDb(db)
    return clone(detalle) as T
  }

  const otRepuestoMatch = pathname.match(/^\/mantenimiento\/ordenes-trabajo\/([^/]+)\/repuestos$/)
  if (otRepuestoMatch && method === 'POST') {
    const ot = db.ots.find((item) => item.id === otRepuestoMatch[1])
    if (!ot) throw new Error('OT no encontrada')

    const repuesto = db.repuestos.find((item) => item.id === body?.repuestoId)
    if (!repuesto) throw new Error('Repuesto no encontrado')

    const cantidad = Number(body?.cantidad ?? 1)
    const usado: RepuestoUsado = {
      id: nextId('ru', ot.repuestosUsados),
      otId: ot.id,
      repuestoId: repuesto.id,
      repuestoNombre: repuesto.nombre,
      repuestoCodigo: repuesto.codigo,
      cantidad,
      costoUnitario: Number(body?.costoUnitario ?? repuesto.precioUnitario),
      costoTotal: cantidad * Number(body?.costoUnitario ?? repuesto.precioUnitario),
    }

    const stockAntes = repuesto.stockActual
    repuesto.stockActual = Math.max(0, repuesto.stockActual - cantidad)
    ot.repuestosUsados.push(usado)
    db.movimientos.unshift({
      id: nextId('mov', db.movimientos),
      repuestoId: repuesto.id,
      repuesto: repuestoSummary(repuesto),
      tipo: 'SALIDA',
      cantidad,
      stockAntes,
      stockDespues: repuesto.stockActual,
      otId: ot.id,
      otNumero: ot.numero,
      notas: 'Consumo desde OT demo',
      usuarioNombre: currentUser.nombre,
      createdAt: new Date().toISOString(),
    })

    saveDb(db)
    return clone(usado) as T
  }

  const otMatch = pathname.match(/^\/mantenimiento\/ordenes-trabajo\/([^/]+)$/)
  if (otMatch && method === 'GET') {
    const ot = db.ots.find((item) => item.id === otMatch[1])
    if (!ot) throw new Error('OT no encontrada')
    return clone(ot) as T
  }

  if (otMatch && method === 'PUT') {
    const ot = db.ots.find((item) => item.id === otMatch[1])
    if (!ot) throw new Error('OT no encontrada')

    Object.assign(ot, body)
    if (body?.estado === 'CERRADA') {
      ot.fechaCierre = new Date().toISOString()
      ot.kmFin = ot.kmFin ?? ot.kmInicio
    }

    saveDb(db)
    return clone(db.ots.find((item) => item.id === ot.id)!) as T
  }

  if (pathname === '/bodega/repuestos' && method === 'GET') {
    const q = params.get('q')?.trim()
    const familiaId = params.get('familiaId')
    const critico = params.get('critico')
    const bajoStock = params.get('bajoStock')

    const filtered = db.repuestos.filter((item) => {
      if (familiaId && item.familiaId !== familiaId) return false
      if (critico === 'true' && !item.critico) return false
      if (bajoStock === 'true' && item.stockActual > item.stockMinimo) return false
      if (!q) return true
      return matchesQuery([item.codigo, item.nombre, item.descripcion ?? '', item.marca ?? ''].join(' '), q)
    })

    return paginate(filtered, params) as T
  }

  if (pathname === '/bodega/repuestos' && method === 'POST') {
    const repuesto: Repuesto = {
      id: nextId('rep', db.repuestos),
      codigo: String(body?.codigo ?? `REP-${db.repuestos.length + 1}`),
      nombre: String(body?.nombre ?? 'Repuesto demo'),
      descripcion: body?.descripcion ?? null,
      marca: body?.marca ?? null,
      familiaId: body?.familiaId ?? null,
      familiaNombre: db.familias.find((item) => item.id === body?.familiaId)?.nombre ?? null,
      subfamiliaId: body?.subfamiliaId ?? null,
      subfamiliaNombre: null,
      unidad: String(body?.unidad ?? body?.unidadMedida ?? 'UN'),
      stockActual: Number(body?.stockActual ?? 0),
      stockMinimo: Number(body?.stockMinimo ?? 0),
      stockMaximo: body?.stockMaximo ?? null,
      ubicacion: body?.ubicacion ?? null,
      precioUnitario: Number(body?.precioUnitario ?? 0),
      critico: Number(body?.stockActual ?? 0) <= Number(body?.stockMinimo ?? 0),
    }

    db.repuestos.unshift(repuesto)
    saveDb(db)
    return clone(repuesto) as T
  }

  const repuestoMatch = pathname.match(/^\/bodega\/repuestos\/([^/]+)$/)
  if (repuestoMatch && method === 'GET') {
    const repuesto = db.repuestos.find((item) => item.id === repuestoMatch[1])
    if (!repuesto) throw new Error('Repuesto no encontrado')
    return clone(repuesto) as T
  }

  if (repuestoMatch && method === 'PUT') {
    const repuesto = db.repuestos.find((item) => item.id === repuestoMatch[1])
    if (!repuesto) throw new Error('Repuesto no encontrado')

    Object.assign(repuesto, body)
    saveDb(db)
    return clone(repuesto) as T
  }

  if (pathname === '/bodega/movimientos' && method === 'GET') {
    const repuestoId = params.get('repuestoId')
    const tipo = params.get('tipo')

    const filtered = db.movimientos.filter((item) => {
      if (repuestoId && item.repuestoId !== repuestoId) return false
      if (tipo && item.tipo !== tipo) return false
      return true
    })

    return paginate(sortByCreatedAtDesc(filtered), params, 30) as T
  }

  if (pathname === '/bodega/movimientos' && method === 'POST') {
    const repuesto = db.repuestos.find((item) => item.id === body?.repuestoId)
    if (!repuesto) throw new Error('Repuesto no encontrado')

    const cantidad = Number(body?.cantidad ?? 0)
    const stockAntes = repuesto.stockActual
    const movementType = asMovimientoTipo(String(body?.tipo ?? 'ENTRADA'), cantidad)

    if (movementType === 'SALIDA' || movementType === 'AJUSTE_NEGATIVO') {
      repuesto.stockActual = Math.max(0, repuesto.stockActual - cantidad)
    } else {
      repuesto.stockActual += cantidad
    }

    const movimiento: MovimientoBodega = {
      id: nextId('mov', db.movimientos),
      repuestoId: repuesto.id,
      repuesto: repuestoSummary(repuesto),
      tipo: movementType,
      cantidad,
      stockAntes,
      stockDespues: repuesto.stockActual,
      otId: null,
      otNumero: null,
      notas: body?.motivo ?? body?.referencia ?? null,
      usuarioNombre: currentUser.nombre,
      createdAt: new Date().toISOString(),
    }

    db.movimientos.unshift(movimiento)
    saveDb(db)
    return clone(movimiento) as T
  }

  if (pathname === '/bodega/bajo-stock' && method === 'GET') {
    return clone(db.repuestos.filter((item) => item.stockActual <= item.stockMinimo)) as T
  }

  if (pathname === '/neumaticos' && method === 'GET') {
    const q = params.get('q')?.trim()
    const estado = params.get('estado')
    const busId = params.get('busId')

    const filtered = db.neumaticos.filter((item) => {
      if (estado && item.estado !== estado) return false
      if (busId && item.busId !== busId) return false
      if (!q) return true
      return matchesQuery([item.serie, item.marca, item.modelo].join(' '), q)
    })

    return paginate(filtered, params) as T
  }

  if (pathname === '/neumaticos' && method === 'POST') {
    const neumatico: Neumatico = {
      id: nextId('neu', db.neumaticos),
      serie: String(body?.serie ?? `N-DEMO-${db.neumaticos.length + 1}`),
      marca: String(body?.marca ?? 'Marca demo'),
      modelo: String(body?.modelo ?? 'Modelo demo'),
      dimensiones: String(body?.dimensiones ?? '295/80 R22.5'),
      estado: body?.estado ?? 'NUEVO',
      desgaste: Number(body?.desgaste ?? 16),
      kmTotales: Number(body?.kmTotales ?? 0),
      posicion: body?.posicion ?? null,
      busId: body?.busId ?? null,
      bus: null,
      instaladoEn: body?.instaladoEn ?? null,
      createdAt: new Date().toISOString(),
    }

    db.neumaticos.unshift(neumatico)
    saveDb(db)
    return clone(db.neumaticos.find((item) => item.id === neumatico.id)!) as T
  }

  const neumaticoInstalarMatch = pathname.match(/^\/neumaticos\/([^/]+)\/instalar$/)
  if (neumaticoInstalarMatch && method === 'POST') {
    const neumatico = db.neumaticos.find((item) => item.id === neumaticoInstalarMatch[1])
    if (!neumatico) throw new Error('Neumático no encontrado')

    neumatico.busId = body?.busId ?? null
    neumatico.posicion = body?.posicion ?? null
    neumatico.estado = 'INSTALADO'
    neumatico.instaladoEn = new Date().toISOString()

    saveDb(db)
    return clone(db.neumaticos.find((item) => item.id === neumatico.id)!) as T
  }

  const neumaticoRetirarMatch = pathname.match(/^\/neumaticos\/([^/]+)\/retirar$/)
  if (neumaticoRetirarMatch && method === 'POST') {
    const neumatico = db.neumaticos.find((item) => item.id === neumaticoRetirarMatch[1])
    if (!neumatico) throw new Error('Neumático no encontrado')

    neumatico.busId = null
    neumatico.posicion = null
    neumatico.estado = 'REENCAUCHADO'

    saveDb(db)
    return clone(db.neumaticos.find((item) => item.id === neumatico.id)!) as T
  }

  const neumaticosPorBusMatch = pathname.match(/^\/neumaticos\/bus\/([^/]+)$/)
  if (neumaticosPorBusMatch && method === 'GET') {
    return clone(db.neumaticos.filter((item) => item.busId === neumaticosPorBusMatch[1])) as T
  }

  const neumaticoMatch = pathname.match(/^\/neumaticos\/([^/]+)$/)
  if (neumaticoMatch && method === 'GET') {
    const neumatico = db.neumaticos.find((item) => item.id === neumaticoMatch[1])
    if (!neumatico) throw new Error('Neumático no encontrado')
    return clone(neumatico) as T
  }

  if (neumaticoMatch && method === 'PUT') {
    const neumatico = db.neumaticos.find((item) => item.id === neumaticoMatch[1])
    if (!neumatico) throw new Error('Neumático no encontrado')

    Object.assign(neumatico, body)
    saveDb(db)
    return clone(db.neumaticos.find((item) => item.id === neumatico.id)!) as T
  }

  if (pathname === '/requisiciones' && method === 'GET') {
    const estado = params.get('estado')
    const filtered = db.requisiciones.filter((item) => !estado || item.estado === estado)
    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/requisiciones' && method === 'POST') {
    const detalles: DetalleRequisicion[] = (body?.detalles ?? []).map(
      (detail: { repuestoId: string; cantidad: number }, index: number) => {
        const repuesto = db.repuestos.find((item) => item.id === detail.repuestoId)
        if (!repuesto) throw new Error('Repuesto no encontrado')

        return {
          id: `reqd${Date.now()}${index}`,
          repuestoId: repuesto.id,
          repuestoCodigo: repuesto.codigo,
          repuestoNombre: repuesto.nombre,
          cantidad: Number(detail.cantidad),
          cantidadAprobada: null,
          precioEstimado: repuesto.precioUnitario,
        }
      }
    )

    const requisicion: Requisicion = {
      id: nextId('req', db.requisiciones),
      numero: nextSequence(db.requisiciones),
      titulo: String(body?.titulo ?? 'Requisición demo'),
      estado: 'BORRADOR',
      solicitanteNombre: currentUser.nombre,
      otId: body?.otId ?? null,
      otNumero: body?.otNumero ?? null,
      motivoRechazo: null,
      notas: body?.notas ?? null,
      detalles,
      totalEstimado: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    db.requisiciones.unshift(requisicion)
    saveDb(db)
    return clone(db.requisiciones.find((item) => item.id === requisicion.id)!) as T
  }

  const requisicionEnviarMatch = pathname.match(/^\/requisiciones\/([^/]+)\/enviar$/)
  if (requisicionEnviarMatch && method === 'POST') {
    const requisicion = db.requisiciones.find((item) => item.id === requisicionEnviarMatch[1])
    if (!requisicion) throw new Error('Requisición no encontrada')

    requisicion.estado = 'ENVIADA'
    requisicion.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(requisicion) as T
  }

  const requisicionAprobarMatch = pathname.match(/^\/requisiciones\/([^/]+)\/aprobar$/)
  if (requisicionAprobarMatch && method === 'POST') {
    const requisicion = db.requisiciones.find((item) => item.id === requisicionAprobarMatch[1])
    if (!requisicion) throw new Error('Requisición no encontrada')

    requisicion.estado = 'APROBADA'
    requisicion.detalles = requisicion.detalles.map((detail) => ({
      ...detail,
      cantidadAprobada: detail.cantidadAprobada ?? detail.cantidad,
    }))
    requisicion.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(requisicion) as T
  }

  const requisicionRechazarMatch = pathname.match(/^\/requisiciones\/([^/]+)\/rechazar$/)
  if (requisicionRechazarMatch && method === 'POST') {
    const requisicion = db.requisiciones.find((item) => item.id === requisicionRechazarMatch[1])
    if (!requisicion) throw new Error('Requisición no encontrada')

    requisicion.estado = 'RECHAZADA'
    requisicion.motivoRechazo = body?.motivo ?? 'Rechazada en demo'
    requisicion.updatedAt = new Date().toISOString()
    saveDb(db)
    return clone(requisicion) as T
  }

  const requisicionMatch = pathname.match(/^\/requisiciones\/([^/]+)$/)
  if (requisicionMatch && method === 'GET') {
    const requisicion = db.requisiciones.find((item) => item.id === requisicionMatch[1])
    if (!requisicion) throw new Error('Requisición no encontrada')
    return clone(requisicion) as T
  }

  if (pathname === '/ordenes-compra' && method === 'GET') {
    const estado = params.get('estado')
    const filtered = db.ordenesCompra.filter((item) => !estado || item.estado === estado)
    return paginate(sortByCreatedAtDesc(filtered), params) as T
  }

  if (pathname === '/ordenes-compra' && method === 'POST') {
    const proveedor = db.proveedores.find((item) => item.id === body?.proveedorId)
    if (!proveedor) throw new Error('Proveedor no encontrado')

    const detalles: DetalleOrdenCompra[] = (body?.detalles ?? []).map(
      (detail: { repuestoId: string; cantidad: number; precioUnitario: number }, index: number) => {
        const repuesto = db.repuestos.find((item) => item.id === detail.repuestoId)
        if (!repuesto) throw new Error('Repuesto no encontrado')

        return {
          id: `ocd${Date.now()}${index}`,
          repuestoId: repuesto.id,
          repuestoCodigo: repuesto.codigo,
          repuestoNombre: repuesto.nombre,
          cantidad: Number(detail.cantidad),
          cantidadRecibida: 0,
          precioUnitario: Number(detail.precioUnitario),
          subtotal: Number(detail.cantidad) * Number(detail.precioUnitario),
        }
      }
    )

    const requisicion = body?.requisicionId
      ? db.requisiciones.find((item) => item.id === body.requisicionId) ?? null
      : null

    const oc: OrdenCompra = {
      id: nextId('oc', db.ordenesCompra),
      numero: nextSequence(db.ordenesCompra),
      estado: 'BORRADOR',
      proveedorId: proveedor.id,
      proveedorNombre: proveedor.nombre,
      requisicionId: requisicion?.id ?? null,
      requisicionNumero: requisicion?.numero ?? null,
      fechaEntregaEsperada: body?.fechaEntregaEsperada
        ? new Date(body.fechaEntregaEsperada).toISOString()
        : null,
      detalles,
      totalOrden: 0,
      notas: body?.notas ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (requisicion) {
      requisicion.estado = 'EN_COMPRA'
      requisicion.updatedAt = new Date().toISOString()
    }

    db.ordenesCompra.unshift(oc)
    saveDb(db)
    return clone(db.ordenesCompra.find((item) => item.id === oc.id)!) as T
  }

  const ocRecibirMatch = pathname.match(/^\/ordenes-compra\/([^/]+)\/recibir$/)
  if (ocRecibirMatch && method === 'POST') {
    const oc = db.ordenesCompra.find((item) => item.id === ocRecibirMatch[1])
    if (!oc) throw new Error('Orden de compra no encontrada')

    oc.detalles = oc.detalles.map((detail) => ({
      ...detail,
      cantidadRecibida: detail.cantidad,
    }))

    oc.estado = 'RECIBIDA'
    oc.updatedAt = new Date().toISOString()

    oc.detalles.forEach((detail) => {
      const repuesto = db.repuestos.find((item) => item.id === detail.repuestoId)
      if (!repuesto) return

      const stockAntes = repuesto.stockActual
      repuesto.stockActual += detail.cantidad
      db.movimientos.unshift({
        id: nextId('mov', db.movimientos),
        repuestoId: repuesto.id,
        repuesto: repuestoSummary(repuesto),
        tipo: 'ENTRADA',
        cantidad: detail.cantidad,
        stockAntes,
        stockDespues: repuesto.stockActual,
        otId: null,
        otNumero: null,
        notas: `Recepción OC-${oc.numero}`,
        usuarioNombre: currentUser.nombre,
        createdAt: new Date().toISOString(),
      })
    })

    saveDb(db)
    return clone(db.ordenesCompra.find((item) => item.id === oc.id)!) as T
  }

  const ocMatch = pathname.match(/^\/ordenes-compra\/([^/]+)$/)
  if (ocMatch && method === 'GET') {
    const oc = db.ordenesCompra.find((item) => item.id === ocMatch[1])
    if (!oc) throw new Error('Orden de compra no encontrada')
    return clone(oc) as T
  }

  if (ocMatch && method === 'PUT') {
    const oc = db.ordenesCompra.find((item) => item.id === ocMatch[1])
    if (!oc) throw new Error('Orden de compra no encontrada')

    Object.assign(oc, body, { updatedAt: new Date().toISOString() })

    if (body?.estado === 'RECIBIDA') {
      oc.detalles = oc.detalles.map((detail) => ({
        ...detail,
        cantidadRecibida: detail.cantidad,
      }))
    }

    saveDb(db)
    return clone(db.ordenesCompra.find((item) => item.id === oc.id)!) as T
  }

  throw new Error(`Ruta demo no implementada: ${method} ${pathname}`)
}
