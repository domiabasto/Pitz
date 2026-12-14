import { router } from "../trpc";
import { adminRouter } from "./admin";
import { authRouter } from "./auth";
import { catalogoRouter } from "./catalogo";
import { pedidosRouter } from "./pedidos";
import { solicitudesRouter } from "./solicitudes";
import { tiendaRouter } from "./tienda";

export const appRouter = router({
  auth: authRouter,
  catalogo: catalogoRouter,
  solicitudes: solicitudesRouter,
  pedidos: pedidosRouter,
  tienda: tiendaRouter,
  admin: adminRouter,
});
export type AppRouter = typeof appRouter;
