/* Mira si hay ofertas nuevas de las marcas seguidas, cuando la pantalla ya esta quieta. No dibuja nada. */
import { useEffect } from "react";
import { useZona } from "../contexto/zona";

const ESPERA_MS = 3500;

export default function PuntoDeComunidad() {
  const { zona } = useZona();
  useEffect(() => {
    if (!zona) return;
    const reloj = setTimeout(() => void import("../utils/novedades").then((m) => m.mirarNovedades(zona)).catch(() => {}), ESPERA_MS);
    return () => clearTimeout(reloj);
  }, [zona]);
  return null;
}
