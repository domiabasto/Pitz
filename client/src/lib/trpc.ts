import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../../../server/routers";
import { leerToken } from "./sesion";

export const trpc = createTRPCReact<AppRouter>();

export const clienteTrpc = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers: () => {
        const t = leerToken();
        return t ? { Authorization: `Bearer ${t}` } : {};
      },
    }),
  ],
});
