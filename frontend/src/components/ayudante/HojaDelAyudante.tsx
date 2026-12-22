import type { PreguntaId } from "../../utils/ayudante/consejos";
import { abrirPanelDelAyudante } from "../../utils/ayudante/desdeAlmacen";
import { leerDias, leerMetas } from "../../utils/comidasGuardadas";
import Hoja from "../HojaDeFitness";
import GloboDeHoy from "./GloboDeHoy";
import PanelDelAyudante from "./PanelDelAyudante";

/*
  Lo que dice el ayudante, desplegado (openspec ayudante-fitness): una hoja desde
  abajo con el consejo del dia y las preguntas. Con una pregunta ya elegida va
  solo la respuesta, para que no quede abajo del consejo.
*/

export default function HojaDelAyudante({ pregunta, onCerrar }: { pregunta?: PreguntaId; onCerrar: () => void }) {
  return (
    <Hoja etiqueta="Tu ayudante" onCerrar={onCerrar}>
      <div className="px-3 pt-3 pb-4">
        <PanelDelAyudante
          inicial={pregunta}
          onCerrar={onCerrar}
          antes={!pregunta && <GloboDeHoy dias={leerDias()} metas={leerMetas()} onPreguntar={abrirPanelDelAyudante} />}
        />
      </div>
    </Hoja>
  );
}
