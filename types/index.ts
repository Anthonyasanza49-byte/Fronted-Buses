// ─── Auth ─────────────────────────────────────────────────────────────────────
export type UserRol = 'ADMIN' | 'JEFE_TALLER' | 'TECNICO' | 'BODEGUERO' | 'SUPERVISOR'

export interface AuthUser {
  id: string
  name: string
  email: string
  rol: UserRol
}

export interface AuthSession {
  user: AuthUser
  token: string
  expiresAt: string
}

// ─── Pagination ────────────────────────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[]
  meta: { total: number; page: number; limit: number; pages: number }
}

// ─── Bus ──────────────────────────────────────────────────────────────────────
export type BusEstado = 'ACTIVO' | 'INACTIVO' | 'EN_MANTENIMIENTO' | 'BAJA'
export type BusTipo = 'BUS_2_EJES' | 'BUS_3_EJES' | 'ARTICULADO' | 'ALIMENTADOR'

export interface Bus {
  id: string
  codigo: string
  placa: string
  nombre: string
  marca: string
  modelo: string
  anio: number
  tipo: BusTipo
  estado: BusEstado
  kmActual: number
  kmUltimoMant: number | null
  promedioKmDia: number | null
  diasTrabSemana: number
  cpKm: number | null
  critico: boolean
  createdAt: string
  updatedAt: string
}

export interface LecturaMedidor {
  id: string
  busId: string
  km: number
  fecha: string
  notas: string | null
}

// ─── Planes preventivos en el bus ─────────────────────────────────────────────
export interface PlanPreventivoBus {
  id: string
  busId: string
  actividadId: string | null
  actividadNombre: string
  nombre: string
  intervaloKm: number | null
  intervaloDias: number | null
  kmProximoMant: number
  fechaProximoMant: string | null
  alertaKm: number
  alertaDias: number
  estado: PrevEstado
}

// ─── Mantenimiento Preventivo ──────────────────────────────────────────────────
export type PrevEstado = 'PENDIENTE' | 'PROXIMO' | 'VENCIDO' | 'COMPLETADO'

export interface MantenimientoPreventivo {
  id: string
  busId: string
  bus: Pick<Bus, 'id' | 'codigo' | 'nombre' | 'kmActual'>
  actividadId: string | null
  actividadNombre: string | null
  nombre: string
  intervaloKm: number | null
  intervaloDias: number | null
  kmProximoMant: number
  fechaProximoMant: string | null
  alertaKm: number
  alertaDias: number
  estado: PrevEstado
  kmRestante: number
  diasRestantes: number | null
  otId: string | null
  createdAt: string
}

// ─── Mantenimiento Correctivo ──────────────────────────────────────────────────
export interface MantenimientoCorrectivo {
  id: string
  busId: string
  bus: Pick<Bus, 'id' | 'codigo' | 'nombre'>
  descripcion: string
  fechaIngreso: string
  fechaSalida: string | null
  tecnicoId: string | null
  notas: string | null
  createdAt: string
}

// ─── Órdenes de Trabajo ────────────────────────────────────────────────────────
export type OTTipo = 'CORRECTIVO' | 'PREVENTIVO'
export type OTEstado = 'ABIERTA' | 'EN_PROCESO' | 'PAUSADA' | 'CERRADA' | 'ANULADA'
export type OTPrioridad = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE'

export interface OrdenTrabajo {
  id: string
  numero: string
  busId: string
  bus: Pick<Bus, 'id' | 'codigo' | 'nombre' | 'placa'>
  tipo: OTTipo
  estado: OTEstado
  prioridad: OTPrioridad
  titulo: string
  descripcion: string | null
  tecnicoId: string | null
  tecnicoNombre: string | null
  kmInicio: number | null
  kmFin: number | null
  costoManoObra: number
  costoRepuestos: number
  costoOtros: number
  costoTotal: number
  fechaAbierta: string
  fechaCierre: string | null
  detalles: DetalleOT[]
  repuestosUsados: RepuestoUsado[]
}

export interface DetalleOT {
  id: string
  otId: string
  descripcion: string
  tecnico: string | null
  horaInicio: string | null
  horaFin: string | null
  costo: number
}

export interface RepuestoUsado {
  id: string
  otId: string
  repuestoId: string
  repuestoNombre: string
  repuestoCodigo: string
  cantidad: number
  costoUnitario: number
  costoTotal: number
}

// ─── Bodega ───────────────────────────────────────────────────────────────────
export interface Repuesto {
  id: string
  codigo: string
  nombre: string
  descripcion: string | null
  marca: string | null
  familiaId: string | null
  familiaNombre: string | null
  subfamiliaId: string | null
  subfamiliaNombre: string | null
  unidad: string
  stockActual: number
  stockMinimo: number
  stockMaximo: number | null
  ubicacion: string | null
  precioUnitario: number
  critico: boolean
}

export type MovimientoTipo = 'ENTRADA' | 'SALIDA' | 'AJUSTE_POSITIVO' | 'AJUSTE_NEGATIVO' | 'TRANSFERENCIA'

export interface MovimientoBodega {
  id: string
  repuestoId: string
  repuesto: Pick<Repuesto, 'id' | 'codigo' | 'nombre'>
  tipo: MovimientoTipo
  cantidad: number
  stockAntes: number
  stockDespues: number
  otId: string | null
  otNumero: string | null
  notas: string | null
  usuarioNombre: string
  createdAt: string
}

// ─── Neumáticos ───────────────────────────────────────────────────────────────
export type NeumaticoEstado = 'NUEVO' | 'INSTALADO' | 'REENCAUCHADO' | 'DESECHADO'

export interface Neumatico {
  id: string
  serie: string
  marca: string
  modelo: string
  dimensiones: string
  estado: NeumaticoEstado
  desgaste: number        // mm, 0-16
  kmTotales: number
  posicion: string | null // e.g. "FL", "FR", "RLO", "RLI"
  busId: string | null
  bus: Pick<Bus, 'id' | 'codigo' | 'nombre'> | null
  instaladoEn: string | null
  createdAt: string
}

// ─── Requisiciones ────────────────────────────────────────────────────────────
export type ReqEstado = 'BORRADOR' | 'ENVIADA' | 'APROBADA' | 'RECHAZADA' | 'EN_COMPRA' | 'RECIBIDA' | 'CERRADA'

export interface Requisicion {
  id: string
  numero: string
  titulo: string | null
  estado: ReqEstado
  solicitanteNombre: string
  otId: string | null
  otNumero: string | null
  motivoRechazo: string | null
  notas: string | null
  detalles: DetalleRequisicion[]
  totalEstimado: number
  createdAt: string
  updatedAt: string
}

export interface DetalleRequisicion {
  id: string
  repuestoId: string
  repuestoCodigo: string
  repuestoNombre: string
  cantidad: number
  cantidadAprobada: number | null
  precioEstimado: number | null
}

// ─── Órdenes de Compra ────────────────────────────────────────────────────────
export type OCEstado = 'BORRADOR' | 'ENVIADA' | 'CONFIRMADA' | 'RECIBIDA_PARCIAL' | 'RECIBIDA' | 'ANULADA'

export interface OrdenCompra {
  id: string
  numero: string
  estado: OCEstado
  proveedorId: string
  proveedorNombre: string
  requisicionId: string | null
  requisicionNumero: string | null
  fechaEntregaEsperada: string | null
  detalles: DetalleOrdenCompra[]
  totalOrden: number
  notas: string | null
  createdAt: string
  updatedAt: string
}

export interface DetalleOrdenCompra {
  id: string
  repuestoId: string
  repuestoCodigo: string
  repuestoNombre: string
  cantidad: number
  cantidadRecibida: number
  precioUnitario: number
  subtotal: number
}

// ─── Maestros / Catálogos ─────────────────────────────────────────────────────
export interface Proveedor {
  id: string
  nombre: string
  rut: string | null
  contacto: string | null
  email: string | null
  telefono: string | null
  activo: boolean
}

export interface Actividad {
  id: string
  nombre: string
  grupoId: string | null
  grupoNombre: string | null
  subgrupoId: string | null
  subgrupoNombre: string | null
  intervaloKm: number | null
  intervaloDias: number | null
  descripcion: string | null
}

export interface FamiliaRepuesto {
  id: string
  nombre: string
  subfamilias: SubfamiliaRepuesto[]
}

export interface SubfamiliaRepuesto {
  id: string
  familiaId: string
  nombre: string
}

// ─── Analytics ────────────────────────────────────────────────────────────────
export interface DashboardStats {
  flotaTotal: number
  flotaOperativa: number
  flotaMantenimiento: number
  otsAbiertas: number
  stockCritico: number
  costoMensual: number
  disponibilidad: number
  alertasPreventivo: number
}

export interface AlertaPreventiva {
  id: string
  busId: string
  busCodigo: string
  busNombre: string
  planNombre: string
  kmRestante: number
  estado: PrevEstado
  kmProximoMant: number
  kmActual: number
}

export interface DisponibilidadDia {
  fecha: string
  porcentaje: number
  operativos: number
  total: number
}

export interface CostoMensual {
  mes: string
  correctivo: number
  preventivo: number
  repuestos: number
  total: number
}

// ─── Predictivo ───────────────────────────────────────────────────────────────
export interface PrediccionFalla {
  busId: string
  busCodigo: string
  busNombre: string
  busModelo: string
  probabilidad: number
  diasRestantes: number | null
  kmRestantes: number | null
  ultimaOT: string | null
  sistema: string
  factor: string
}

// ─── Usuarios / Admin ─────────────────────────────────────────────────────────
export interface Usuario {
  id: string
  nombre: string
  email: string
  rol: UserRol
  activo: boolean
  createdAt: string
}
