import { useEffect } from "react";
import type { PreguntaId } from "../../utils/ayudante/consejos";
import { abrirPanelDelAyudante } from "../../utils/ayudante/desdeAlmacen";
import { leerDias, leerMetas } from "../../utils/comidasGuardadas";
import GloboDeHoy from "./GloboDeHoy";
import PanelDelAyudante from "./PanelDelAyudante";

/*
  Lo que dice el ayudante, desplegado (openspec ayudante-fitness): una hoja desde
  abajo con el consejo del dia y las preguntas. Con una pregunta ya elegida va
  solo la respuesta, para que no quede abajo del consejo.
*/

export default function HojaDelAyudante({ pregunta, onCerrar }: { pregunta?: PreguntaId; onCerrar: () => void }) {
  useEffect(() => {
    const alApretar = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alApretar);
    return () => window.removeEventListener("keydown", alApretar);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-[1600] flex flex-col justify-end sm:justify-center sm:items-center bg-tinta/40" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tu ayudante"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-lienzo px-3 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))]"
      >
        <PanelDelAyudante
          inicial={pregunta}
          onCerrar={onCerrar}
          antes={!pregunta && <GloboDeHoy dias={leerDias()} metas={leerMetas()} onPreguntar={abrirPanelDelAyudante} />}
        />
      </div>
    </div>
  );
}
