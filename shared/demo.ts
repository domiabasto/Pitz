/** Cuentas de la vista previa pública (MODO_DEMO=1). No son secretas: sólo existen en la base demo. */
export const PASSWORD_DEMO = "demo1234";
export const CUENTAS_DEMO = {
  mecanico: { nombre: "Mecánico demo", telefono: "8100000001", etiqueta: "Mecánico" },
  tienda: { nombre: "Mostrador demo", telefono: "8100000002", etiqueta: "Refaccionaria" },
  admin: { nombre: "Admin demo", telefono: "8100000009", etiqueta: "Admin" },
} as const;
