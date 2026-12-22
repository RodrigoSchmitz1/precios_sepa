import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import Icono from "../Icono";
import { fechaLocal, leerDias, leerMetas } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import FocoDeProgreso from "./FocoDeProgreso";
import LoQueMasComiste from "./LoQueMasComiste";
import ObjetivoYPerfil from "./ObjetivoYPerfil";
import Pilas from "./Pilas";
import TuPeso from "./TuPeso";

/*
  Progreso (openspec fitness-progreso-y-cuidado): el foco de la semana, cada dia
  como una pila de discos, lo que mas comiste y, cerrado, el peso. Ningun dia se
  compara con la meta.
*/

export default function Progreso() {
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  const [formulario, setFormulario] = useState(false);
  const [version, setVersion] = useState(0);
  const releer = () => {
    setDias(leerDias());
    setMetas(leerMetas());
  };
  // Lo que llego de la cuenta (otro telefono) se vuelve a leer.
  useEffect(() => {
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  const hoy = fechaLocal();
  const hayComidas = Object.values(dias).some((d) => d.length > 0);

  return (
    <div>
      <FocoDeProgreso dias={dias} metas={metas} hoy={hoy} />
      <Pilas dias={dias} hoy={hoy} />
      {hayComidas && <LoQueMasComiste dias={dias} hoy={hoy} />}
      <TuPeso dias={dias} metas={metas} hoy={hoy} version={version} alCambiar={releer} />
      <div className="fit-abajo">
        <button type="button" onClick={() => setFormulario(!formulario)} aria-expanded={formulario} className="fit-linea">
          Mis metas y objetivo
          <Icono de={ChevronRight} />
        </button>
        {formulario && (
          <ObjetivoYPerfil
            onGuardado={() => {
              releer();
              setVersion((v) => v + 1);
            }}
            onCerrar={() => setFormulario(false)}
          />
        )}
      </div>
    </div>
  );
}
