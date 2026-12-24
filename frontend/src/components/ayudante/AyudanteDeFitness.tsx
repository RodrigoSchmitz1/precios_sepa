import { useEffect, useState, type ReactNode } from "react";
import type { PreguntaId } from "../../utils/ayudante/consejos";
import { EVENTO_ABRIR_PANEL, EVENTO_ELEGIR_AYUDANTE, elegirOtroAyudante } from "../../utils/ayudante/desdeAlmacen";
import Hoja from "../HojaDeFitness";
import AvisoDelAyudante from "./AvisoDelAyudante";
import CaraDelAyudante from "./CaraDelAyudante";
import ElegirAyudante from "./ElegirAyudante";
import HojaDelAyudante from "./HojaDelAyudante";
import { useEstadoAyudante } from "./useAyudante";

/*
  Lo del ayudante que va en toda la pagina de Fitness (openspec ayudante-fitness):
  elegir la mascota la primera vez, la hoja con el consejo y las preguntas, y el
  aviso al anotar. En Hoy se entra desde el escenario (PanelConAyudante); en las
  otras pestañas, con un boton al final.
*/


export default function AyudanteDeFitness({ enHoy = false, children }: { enHoy?: boolean; children?: ReactNode }) {
  const [estado, cambiar] = useEstadoAyudante();
  const [panel, setPanel] = useState<{ pregunta?: PreguntaId; n: number } | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  useEffect(() => {
    const elegir = () => setEligiendo(true);
    window.addEventListener(EVENTO_ELEGIR_AYUDANTE, elegir);
    return () => window.removeEventListener(EVENTO_ELEGIR_AYUDANTE, elegir);
  }, []);
  useEffect(() => {
    const abrir = (e: Event) => setPanel((p) => ({ pregunta: (e as CustomEvent<{ pregunta?: PreguntaId }>).detail?.pregunta, n: (p?.n ?? 0) + 1 }));
    window.addEventListener(EVENTO_ABRIR_PANEL, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_PANEL, abrir);
  }, []);

  const conMascota = estado.mascota === "gorila" || estado.mascota === "coneja";
  return (
    <>
      {estado.mascota === null && (
        <div className="px-5 pt-4 sm:px-0 sm:pt-0">
          <ElegirAyudante estado={estado} onGuardar={(mascota, apodo) => cambiar((e) => ({ ...e, mascota, apodo }))} />
        </div>
      )}
      {children}
      {estado.mascota !== null && !enHoy && (
        <div className="px-5 sm:px-0">
          <button type="button" onClick={() => setPanel({ n: 1 })} aria-label="Preguntale a tu ayudante" className="flex items-center gap-3 w-full min-h-11 mt-3 px-3 py-1 rounded-2xl bg-papel border border-linea text-left">
            {conMascota && <CaraDelAyudante estado={estado} humor="contenta" tamano={48} />}
            <span className="text-sm font-bold text-tinta">Preguntale a tu ayudante</span>
            <span className="ml-auto text-xs text-tinta-suave">¿Qué ceno? ¿Cómo voy?</span>
          </button>
        </div>
      )}
      {estado.mascota !== null && !enHoy && (
        <div className="px-5 sm:px-0">
          <button type="button" onClick={elegirOtroAyudante} className="min-h-11 text-sm font-bold text-marca underline underline-offset-2">
            Cambiar mascota o apodo
          </button>
        </div>
      )}
      {eligiendo && (
        <Hoja etiqueta="Cambiar mascota o apodo" onCerrar={() => setEligiendo(false)}>
          <div className="px-3 pt-3 pb-4">
            <ElegirAyudante
              estado={estado}
              onGuardar={(mascota, apodo) => {
                cambiar((e) => ({ ...e, mascota, apodo }));
                setEligiendo(false);
              }}
              onCerrar={() => setEligiendo(false)}
            />
          </div>
        </Hoja>
      )}
      {panel && <HojaDelAyudante key={panel.n} pregunta={panel.pregunta} onCerrar={() => setPanel(null)} />}
      <AvisoDelAyudante />
    </>
  );
}
