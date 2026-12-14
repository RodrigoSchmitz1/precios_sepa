import { useCallback, useState } from "react";
import { useMovimientoReducido } from "./useMovimientoReducido";

/*
  La animacion de entrada de un bloque (openspec gastos-y-tarjeta-con-otra-cara):
  arranca cuando el bloque entra en pantalla y una sola vez por sesion, asi
  volver a la pantalla no repite el show. Sin IntersectionObserver o con
  movimiento reducido, todo se muestra ya terminado.
*/
const PREFIJO = "changuito.visto.";

function yaSeVio(clave: string): boolean {
  try {
    return window.sessionStorage.getItem(PREFIJO + clave) === "1";
  } catch {
    return false;
  }
}

function marcarVisto(clave: string) {
  try {
    window.sessionStorage.setItem(PREFIJO + clave, "1");
  } catch {
    /* sin sessionStorage se anima cada vez: no rompe nada */
  }
}

export function useAlVerse(clave: string) {
  const reducido = useMovimientoReducido();
  const [primeraVez] = useState(() => typeof IntersectionObserver !== "undefined" && !yaSeVio(clave));
  const [visto, setVisto] = useState(false);
  const animar = primeraVez && !reducido;
  const ref = useCallback(
    (elemento: Element | null) => {
      if (!elemento || !animar) return;
      const observador = new IntersectionObserver((entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        observador.disconnect();
        marcarVisto(clave);
        setVisto(true);
      });
      observador.observe(elemento);
      return () => observador.disconnect();
    },
    [animar, clave],
  );
  return { ref, animar, visible: !animar || visto };
}
