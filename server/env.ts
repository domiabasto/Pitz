import "dotenv/config";

function num(v: string | undefined, porDefecto: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
}

export const ENV = {
  produccion: process.env.NODE_ENV === "production",
  puerto: num(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL ?? "",
  jwtSecret: process.env.JWT_SECRET ?? "",
  radioSolicitudKm: num(process.env.RADIO_SOLICITUD_KM, 15),
  minutosSolicitud: num(process.env.MINUTOS_SOLICITUD, 30),
  domiriderUrl: (process.env.DOMIRIDER_API_URL ?? "").replace(/\/+$/, ""),
  domiriderKey: process.env.DOMIRIDER_API_KEY ?? "",
  // Vista previa pública: repartidor simulado (sin llamar a DomiRider) y cuentas demo en la pantalla de entrar
  domiriderSimulado: process.env.DOMIRIDER_SIMULADO === "1",
  modoDemo: process.env.MODO_DEMO === "1",
};

export function validarEnv() {
  const faltan: string[] = [];
  if (!ENV.databaseUrl) faltan.push("DATABASE_URL");
  if (!ENV.jwtSecret || ENV.jwtSecret.length < 24) faltan.push("JWT_SECRET (mínimo 24 caracteres)");
  if (faltan.length) throw new Error(`[Pitz] Faltan variables de entorno: ${faltan.join(", ")}`);
  if (ENV.domiriderSimulado) {
    console.warn("[Pitz] DomiRider SIMULADO: los envíos son de mentira (sólo para vista previa).");
  } else if (!ENV.domiriderUrl || !ENV.domiriderKey) {
    console.warn("[Pitz] DomiRider no configurado: los pedidos se crean pero sin pedir repartidor.");
  }
}
