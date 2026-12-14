import { useState } from "react";
import { Mapa } from "./Mapa";

// Centro de Monterrey
export const MONTERREY = { lat: 25.6866, lng: -100.3161 };

/** Pin del taller/tienda: toca el mapa o usa la ubicación del teléfono. Sin geocodificación de pago. */
export function ElegirUbicacion({ valor, onCambio }: { valor: { lat: number; lng: number } | null; onCambio: (p: { lat: number; lng: number }) => void }) {
  const [error, setError] = useState<string | null>(null);
  const usarGps = () => {
    setError(null);
    if (!navigator.geolocation) return setError("Tu navegador no comparte ubicación.");
    navigator.geolocation.getCurrentPosition(
      (p) => onCambio({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setError("No pudimos leer tu ubicación. Toca el mapa donde está el lugar."),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="etiqueta mb-0">Ubicación en el mapa</span>
        <button type="button" onClick={usarGps} className="text-sm font-semibold underline decoration-amarillo decoration-2">Usar mi ubicación</button>
      </div>
      <Mapa centro={valor ?? MONTERREY} marcarCentro={!!valor} ajustar={false} onClicMapa={onCambio} alto="h-56" />
      <p className="text-xs text-gris">{valor ? "Listo. Toca otra parte del mapa para moverlo." : "Toca el mapa donde está el lugar."}</p>
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
