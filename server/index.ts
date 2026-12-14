import express from "express";
import path from "node:path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { getDb } from "./db";
import { ENV, validarEnv } from "./env";
import { appRouter } from "./routers";
import { iniciarSincronizacion } from "./servicios";
import { crearContexto } from "./trpc";

async function main() {
  validarEnv();
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16mb" })); // el inventario en CSV puede pesar
  app.get("/api/salud", (_req, res) => res.json({ ok: true, app: "birlo" }));
  app.use("/api/trpc", createExpressMiddleware({ router: appRouter, createContext: crearContexto }));

  if (ENV.produccion) {
    const publico = path.resolve(import.meta.dirname, "public");
    app.use(express.static(publico, { index: false, maxAge: "1h" }));
    app.get("*", (_req, res) => res.sendFile(path.join(publico, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  }

  iniciarSincronizacion(getDb());
  app.listen(ENV.puerto, () => console.log(`[Birlo] escuchando en http://localhost:${ENV.puerto}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
