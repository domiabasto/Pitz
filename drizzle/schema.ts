/**
 * Esquema de Pitz (MySQL + Drizzle).
 * Regla: migraciones sólo aditivas una vez que haya datos reales.
 */
import {
  boolean,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const ROLES = ["mecanico", "refaccionaria", "admin"] as const;
export type Rol = (typeof ROLES)[number];

/** Cuentas: mecánicos (dueños de taller), personal de refaccionaria y admins de Pitz. */
export const usuarios = mysqlTable("usuarios", {
  id: int("id").autoincrement().primaryKey(),
  rol: mysqlEnum("rol", ROLES).notNull(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  telefono: varchar("telefono", { length: 20 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 100 }).notNull(),
  // Mecánico: datos de su taller (adonde llega la pieza)
  nombreTaller: varchar("nombreTaller", { length: 120 }),
  direccion: varchar("direccion", { length: 255 }),
  latitud: decimal("latitud", { precision: 10, scale: 7 }),
  longitud: decimal("longitud", { precision: 10, scale: 7 }),
  // Personal de refaccionaria
  refaccionariaId: int("refaccionariaId"),
  activo: boolean("activo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [uniqueIndex("usuarios_telefono").on(t.telefono)]);
export type Usuario = typeof usuarios.$inferSelect;

export const FUENTES_INVENTARIO = ["ninguna", "archivo", "erp"] as const;

/** Refaccionarias afiliadas. */
export const refaccionarias = mysqlTable("refaccionarias", {
  id: int("id").autoincrement().primaryKey(),
  nombre: varchar("nombre", { length: 120 }).notNull(),
  telefono: varchar("telefono", { length: 20 }).notNull(),
  direccion: varchar("direccion", { length: 255 }).notNull(),
  municipio: varchar("municipio", { length: 80 }),
  latitud: decimal("latitud", { precision: 10, scale: 7 }).notNull(),
  longitud: decimal("longitud", { precision: 10, scale: 7 }).notNull(),
  activa: boolean("activa").default(true).notNull(),
  comisionPct: decimal("comisionPct", { precision: 5, scale: 2 }).default("0").notNull(),
  // De dónde sale su inventario real: ninguna (sólo cotiza), archivo (Excel/CSV) o erp (conector)
  fuenteInventario: mysqlEnum("fuenteInventario", FUENTES_INVENTARIO).default("ninguna").notNull(),
  sistemaErp: varchar("sistemaErp", { length: 60 }), // p. ej. «Aspel SAE», «Microsip», «Odoo»
  ultimoCorteInventario: timestamp("ultimoCorteInventario"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Refaccionaria = typeof refaccionarias.$inferSelect;

/** Inventario real de cada refaccionaria (sube por archivo o por conector ERP). */
export const inventario = mysqlTable("inventario", {
  id: int("id").autoincrement().primaryKey(),
  refaccionariaId: int("refaccionariaId").notNull(),
  sku: varchar("sku", { length: 80 }).notNull(), // clave interna de la tienda
  descripcion: varchar("descripcion", { length: 255 }).notNull(),
  marca: varchar("marca", { length: 80 }),
  numeroParte: varchar("numeroParte", { length: 80 }),
  // Texto normalizado para buscar (minúsculas, sin acentos): descripción + marca + número de parte + aplicaciones
  textoBusqueda: text("textoBusqueda").notNull(),
  aplicaciones: text("aplicaciones"), // «Nissan Tsuru 1992-2017», libre por ahora
  fotoUrl: varchar("fotoUrl", { length: 500 }), // foto de la pieza (https), viene del CSV de la tienda
  precio: decimal("precio", { precision: 10, scale: 2 }).notNull(),
  existencia: int("existencia").notNull(),
  actualizadoAt: timestamp("actualizadoAt").defaultNow().notNull(),
}, (t) => [
  uniqueIndex("inventario_tienda_sku").on(t.refaccionariaId, t.sku),
  index("inventario_parte").on(t.numeroParte),
]);
export type ArticuloInventario = typeof inventario.$inferSelect;

export const ESTADOS_SOLICITUD = ["abierta", "elegida", "cancelada", "expirada"] as const;

/** Lo que pide el mecánico cuando no encuentra la pieza en inventario (o quiere más opciones). */
export const solicitudes = mysqlTable("solicitudes", {
  id: int("id").autoincrement().primaryKey(),
  mecanicoId: int("mecanicoId").notNull(),
  vehiculoMarca: varchar("vehiculoMarca", { length: 60 }).notNull(),
  vehiculoModelo: varchar("vehiculoModelo", { length: 60 }).notNull(),
  vehiculoAnio: int("vehiculoAnio").notNull(),
  vehiculoMotor: varchar("vehiculoMotor", { length: 60 }),
  pieza: varchar("pieza", { length: 200 }).notNull(),
  numeroParte: varchar("numeroParte", { length: 80 }),
  cantidad: int("cantidad").default(1).notNull(),
  notas: text("notas"),
  fotoUrl: varchar("fotoUrl", { length: 500 }),
  // Destino (el taller) copiado al crear, por si el mecánico cambia de dirección después
  direccion: varchar("direccion", { length: 255 }).notNull(),
  latitud: decimal("latitud", { precision: 10, scale: 7 }).notNull(),
  longitud: decimal("longitud", { precision: 10, scale: 7 }).notNull(),
  estado: mysqlEnum("estado", ESTADOS_SOLICITUD).default("abierta").notNull(),
  expiraAt: timestamp("expiraAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [index("solicitudes_estado").on(t.estado, t.expiraAt)]);
export type Solicitud = typeof solicitudes.$inferSelect;

export const ESTADOS_COTIZACION = ["enviada", "aceptada", "descartada"] as const;

/** Respuesta de una refaccionaria a una solicitud. */
export const cotizaciones = mysqlTable("cotizaciones", {
  id: int("id").autoincrement().primaryKey(),
  solicitudId: int("solicitudId").notNull(),
  refaccionariaId: int("refaccionariaId").notNull(),
  usuarioId: int("usuarioId").notNull(), // quién de la tienda cotizó
  precioUnitario: decimal("precioUnitario", { precision: 10, scale: 2 }).notNull(),
  marcaPieza: varchar("marcaPieza", { length: 80 }),
  numeroParte: varchar("numeroParte", { length: 80 }),
  minutosPreparacion: int("minutosPreparacion").default(10).notNull(),
  notas: text("notas"),
  estado: mysqlEnum("estado", ESTADOS_COTIZACION).default("enviada").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (t) => [uniqueIndex("cotizaciones_solicitud_tienda").on(t.solicitudId, t.refaccionariaId)]);
export type Cotizacion = typeof cotizaciones.$inferSelect;

export const ESTADOS_PEDIDO = [
  "por_confirmar", // la tienda debe confirmar que la pieza sigue ahí
  "preparando", // confirmada; se pidió repartidor a DomiRider
  "listo_recoger", // recoger en tienda: ya está apartada en mostrador
  "en_camino", // el repartidor la recogió
  "entregado",
  "cancelado",
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const TIPOS_ENTREGA = ["envio", "recoger"] as const;
export type TipoEntrega = (typeof TIPOS_ENTREGA)[number];

export const ORIGENES_PEDIDO = ["cotizacion", "inventario"] as const;

/** Pedido confirmado: sale de una cotización aceptada o de comprar directo del inventario real. */
export const pedidos = mysqlTable("pedidos", {
  id: int("id").autoincrement().primaryKey(),
  codigo: varchar("codigo", { length: 20 }).notNull(), // PZ-XXXXXX, legible para tienda y mecánico
  origen: mysqlEnum("origen", ORIGENES_PEDIDO).notNull(),
  solicitudId: int("solicitudId"),
  cotizacionId: int("cotizacionId"),
  inventarioId: int("inventarioId"),
  mecanicoId: int("mecanicoId").notNull(),
  refaccionariaId: int("refaccionariaId").notNull(),
  descripcion: varchar("descripcion", { length: 255 }).notNull(),
  cantidad: int("cantidad").notNull(),
  precioUnitario: decimal("precioUnitario", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  envio: decimal("envio", { precision: 10, scale: 2 }).default("0").notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  // envio = DomiRider lo lleva al taller · recoger = el mecánico pasa al mostrador (sin envío)
  tipoEntrega: mysqlEnum("tipoEntrega", TIPOS_ENTREGA).default("envio").notNull(),
  metodoPago: mysqlEnum("metodoPago", ["efectivo"]).default("efectivo").notNull(),
  destinoDireccion: varchar("destinoDireccion", { length: 255 }).notNull(),
  destinoLatitud: decimal("destinoLatitud", { precision: 10, scale: 7 }).notNull(),
  destinoLongitud: decimal("destinoLongitud", { precision: 10, scale: 7 }).notNull(),
  estado: mysqlEnum("estado", ESTADOS_PEDIDO).default("por_confirmar").notNull(),
  motivoCancelacion: varchar("motivoCancelacion", { length: 255 }),
  // DomiRider
  domiriderOrderId: varchar("domiriderOrderId", { length: 64 }),
  domiriderCodigo: varchar("domiriderCodigo", { length: 40 }),
  domiriderEstado: varchar("domiriderEstado", { length: 30 }),
  repartidorNombre: varchar("repartidorNombre", { length: 120 }),
  repartidorTelefono: varchar("repartidorTelefono", { length: 20 }),
  llegadaEstimada: timestamp("llegadaEstimada"),
  errorEnvio: varchar("errorEnvio", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (t) => [
  uniqueIndex("pedidos_codigo").on(t.codigo),
  index("pedidos_estado").on(t.estado),
]);
export type Pedido = typeof pedidos.$inferSelect;
