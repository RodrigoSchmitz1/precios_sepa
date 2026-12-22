import { useEffect, useRef, useState } from "react";
import type { Momento } from "../../utils/comidasGuardadas";
import { EVENTO_ANOTADO, construirCtx } from "../../utils/ayudante/desdeAlmacen";
import { reaccionAlAnotar, type Reaccion } from "../../utils/ayudante/reaccion";
import CaraDelAyudante from "./CaraDelAyudante";
import { useDatosDelAyudante, useEstadoAyudante } from "./useAyudante";

/*
  Aviso al anotar (openspec ayudante-fitness): una frase corta sobre la comida que
  se acaba de anotar. Aparece abajo, arriba de la barra del celular, desaparece
  sola y no bloquea la pantalla. Lee lo anotado del telefono en el momento del
  evento, que se manda despues de guardar.
*/

const SEGUNDOS = 6;

export default function AvisoDelAyudante() {
  const datos = useDatosDelAyudante();
  const [estado] = useEstadoAyudante();
  const [visible, setVisible] = useState<Reaccion | null>(null);
  const reloj = useRef<number>(0);

  useEffect(() => {
    if (!datos) return;
    const alAnotar = (e: Event) => {
      const momento = (e as CustomEvent<{ momento?: Momento }>).detail?.momento;
      const reaccion = reaccionAlAnotar(construirCtx(datos.bases, datos.referencia), momento);
      window.clearTimeout(reloj.current);
      setVisible(reaccion);
      if (reaccion) reloj.current = window.setTimeout(() => setVisible(null), SEGUNDOS * 1000);
    };
    window.addEventListener(EVENTO_ANOTADO, alAnotar);
    return () => {
      window.removeEventListener(EVENTO_ANOTADO, alAnotar);
      window.clearTimeout(reloj.current);
    };
  }, [datos]);

  if (!visible) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-[calc(84px+var(--alto-del-aviso,0px)+env(safe-area-inset-bottom))] sm:bottom-[calc(24px+var(--alto-del-aviso,0px))] sm:left-auto sm:right-6 sm:w-96 z-[1700] rounded-2xl bg-tinta text-white px-3 py-2 flex items-center gap-3 shadow-flotante">
      <CaraDelAyudante estado={estado} humor={visible.humor} tamano={44} />
      <span className="text-sm flex-1">{visible.texto}</span>
      <button type="button" onClick={() => setVisible(null)} aria-label="Cerrar el aviso" className="shrink-0 w-11 h-11 grid place-items-center text-lg text-white/80">
        ×
      </button>
    </div>
  );
}
