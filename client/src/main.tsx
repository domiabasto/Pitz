import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { clienteTrpc, trpc } from "./lib/trpc";

function Raiz() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true } } }));
  return (
    <trpc.Provider client={clienteTrpc} queryClient={qc}>
      <QueryClientProvider client={qc}>
        <App />
      </QueryClientProvider>
    </trpc.Provider>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Raiz /></StrictMode>);
