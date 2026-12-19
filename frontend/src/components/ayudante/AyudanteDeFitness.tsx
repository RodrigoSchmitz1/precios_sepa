import { useEffect, useState } from "react";
import type { PreguntaId } from "../../utils/ayudante/consejos";
import { EVENTO_ABRIR_PANEL } from "../../utils/ayudante/desdeAlmacen";
import AvisoDelAyudante from "./AvisoDelAyudante";
import CaraDelAyudante from "./CaraDelAyudante";
import ElegirAyudante from "./ElegirAyudante";
import HojaDelAyudante from "./HojaDelAyudante";
import { useEstadoAyudante } from "./useAyudante";

/*
  Lo del ayudante que va en toda la pagina de Fitness (openspec ayudante-fitness):
  elegir la mascota la primera vez, la hoja con el consejo y las preguntas, y el
  aviso al anotar. En Hoy se entra tocando al ayudante del panel; en las otras
  pestanias (o sin mascota), con un boton.
*/


export default function AyudanteDeFitness({ enHoy = false }: { enHoy?: boolean }) {
  const [estado, cambiar] = useEstadoAyudante();
  const [panel, setPanel] = useState<{ pregunta?: PreguntaId; n: number } | null>(null);
  useEffect(() => {
    const abrir = (e: Event) => setPanel((p) => ({ pregunta: (e as CustomEvent<{ pregunta?: PreguntaId }>).detail?.pregunta, n: (p?.n ?? 0) + 1 }));
    window.addEventListener(EVENTO_ABRIR_PANEL, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_PANEL, abrir);
  }, []);

  const conMascota = estado.mascota === "gorila" || estado.mascota === "coneja";
  return (
    <>
      {estado.mascota === null && <ElegirAyudante estado={estado} onGuardar={(mascota, apodo) => cambiar((e) => ({ ...e, mascota, apodo }))} />}
      {estado.mascota !== null && !(enHoy && conMascota) && (
        <button type="button" onClick={() => setPanel({ n: 1 })} aria-label="Preguntale a tu ayudante" className="flex items-center gap-3 w-full min-h-11 mb-3 px-3 py-1 rounded-2xl bg-white border border-linea text-left">
          {conMascota && <CaraDelAyudante estado={estado} humor="contenta" tamano={48} />}
          <span className="text-sm font-bold text-tinta">Preguntale a tu ayudante</span>
          <span className="ml-auto text-xs text-tinta-suave">¿Qué ceno? ¿Cómo voy?</span>
        </button>
      )}
      {panel && <HojaDelAyudante key={panel.n} pregunta={panel.pregunta} onCerrar={() => setPanel(null)} />}
      <AvisoDelAyudante />
    </>
  );
}
