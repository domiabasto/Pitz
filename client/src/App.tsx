import { Route, Switch } from "wouter";
import { Cargando, Layout } from "./components/Layout";
import { trpc } from "./lib/trpc";
import { leerToken } from "./lib/sesion";
import Entrar from "./pages/Entrar";
import Buscar from "./pages/mecanico/Buscar";
import NuevaSolicitud from "./pages/mecanico/NuevaSolicitud";
import DetalleSolicitud from "./pages/mecanico/DetalleSolicitud";
import MisSolicitudes from "./pages/mecanico/MisSolicitudes";
import MisPedidos from "./pages/mecanico/MisPedidos";
import DetallePedido from "./pages/mecanico/DetallePedido";
import MiTaller from "./pages/mecanico/MiTaller";
import TiendaSolicitudes from "./pages/tienda/Solicitudes";
import TiendaPedidos from "./pages/tienda/Pedidos";
import TiendaInventario from "./pages/tienda/Inventario";
import AdminRefaccionarias from "./pages/admin/Refaccionarias";
import AdminPedidos from "./pages/admin/Pedidos";

export default function App() {
  if (!leerToken()) return <Entrar />;
  return <ConSesion />;
}

function ConSesion() {
  const yo = trpc.auth.yo.useQuery(undefined, { retry: false });
  if (yo.isLoading) return <Cargando />;
  if (yo.error || !yo.data) return <Entrar error="Tu sesión expiró. Entra de nuevo." />;
  const u = yo.data;

  if (u.rol === "mecanico") {
    return (
      <Layout subtitulo={u.nombreTaller ?? undefined} pestanas={[{ a: "/", texto: "Buscar pieza" }, { a: "/solicitudes", texto: "Cotizaciones" }, { a: "/pedidos", texto: "Mis pedidos" }, { a: "/taller", texto: "Mi taller" }]}>
        <Switch>
          <Route path="/" component={Buscar} />
          <Route path="/solicitudes/nueva" component={NuevaSolicitud} />
          <Route path="/solicitudes/:id">{(p) => <DetalleSolicitud id={Number(p.id)} />}</Route>
          <Route path="/solicitudes" component={MisSolicitudes} />
          <Route path="/pedidos/:id">{(p) => <DetallePedido id={Number(p.id)} />}</Route>
          <Route path="/pedidos" component={MisPedidos} />
          <Route path="/taller" component={MiTaller} />
          <Route><Buscar /></Route>
        </Switch>
      </Layout>
    );
  }
  if (u.rol === "refaccionaria") {
    return (
      <Layout subtitulo={u.tienda?.nombre} pestanas={[{ a: "/", texto: "Solicitudes" }, { a: "/pedidos", texto: "Pedidos" }, { a: "/inventario", texto: "Inventario" }]}>
        <Switch>
          <Route path="/pedidos" component={TiendaPedidos} />
          <Route path="/inventario" component={TiendaInventario} />
          <Route><TiendaSolicitudes /></Route>
        </Switch>
      </Layout>
    );
  }
  return (
    <Layout subtitulo="Admin" pestanas={[{ a: "/", texto: "Refaccionarias" }, { a: "/pedidos", texto: "Pedidos" }]}>
      <Switch>
        <Route path="/pedidos" component={AdminPedidos} />
        <Route><AdminRefaccionarias /></Route>
      </Switch>
    </Layout>
  );
}
