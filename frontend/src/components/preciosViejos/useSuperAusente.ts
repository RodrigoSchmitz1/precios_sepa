import { useCallback, useEffect, useState } from "react";
import { obtenerSuperAusente, type PedidoDeSuperAusente } from "../../api/client";
import type { SuperAusente } from "../../types";

type Estado = { datos: SuperAusente | null; error: string | null };
const NADA: Estado = { datos: null, error: null };

/** Como useOfertas: `clave` es el pedido como texto; vacia, no se pide nada. */
export function useSuperAusente(clave: string, espera = 0) {
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<Estado & { clave: string }>({ clave: "", ...NADA });
  const pedida = clave ? `${intento}|${clave}` : "";

  useEffect(() => {
    if (!pedida) return;
    let cancelado = false;
    const pedir = () => {
      obtenerSuperAusente(JSON.parse(pedida.slice(pedida.indexOf("|") + 1)) as PedidoDeSuperAusente)
        .then((datos) => !cancelado && setEstado({ clave: pedida, datos, error: null }))
        .catch((e: Error) => !cancelado && setEstado({ clave: pedida, datos: null, error: e.message }));
    };
    const reloj = espera ? window.setTimeout(pedir, espera) : (pedir(), 0);
    return () => {
      cancelado = true;
      window.clearTimeout(reloj);
    };
  }, [pedida, espera]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  const actual = estado.clave === pedida ? estado : NADA;
  return { datos: actual.datos, error: actual.error, reintentar };
}
