import { useEffect, useMemo, useState } from "react";
import { obtenerCadenasDeOtroDia } from "../api/client";
import { ausentesDeLaZona, type CadenaAusente, type CadenasDeOtroDia } from "../utils/cadenasDeOtroDia";
import { useZona } from "./zona";

// Una sola peticion por carga del sitio, compartida entre las paginas.
let pedido: Promise<CadenasDeOtroDia | null> | null = null;

/** Que cadenas vienen con precios de otro dia o quedaron afuera; null si no se sabe. */
export function useCadenasDeOtroDia(): CadenasDeOtroDia | null {
  const [datos, setDatos] = useState<CadenasDeOtroDia | null>(null);
  useEffect(() => {
    let cancelado = false;
    // Informa y nada mas: si falla, la pagina sigue igual.
    pedido ??= Promise.resolve().then(() => obtenerCadenasDeOtroDia()).catch(() => null);
    void pedido.then((d) => !cancelado && setDatos(d));
    return () => {
      cancelado = true;
    };
  }, []);
  return datos;
}

/** Los super de tu zona que no publican sus precios: se muestran igual, diciendo desde cuando. */
export function useAusentesDeLaZona(): CadenaAusente[] {
  const datos = useCadenasDeOtroDia();
  const { zona } = useZona();
  return useMemo(() => ausentesDeLaZona(datos, zona?.cadenas ?? null), [datos, zona]);
}
