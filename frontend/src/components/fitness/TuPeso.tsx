import { useEffect, useRef, useState } from "react";
import { Eye, X } from "lucide-react";
import Icono from "../Icono";
import type { Metas } from "../../utils/comidas";
import { ajusteDescartadoEl, descartarAjuste, leerPerfil, leerPesos, type Anotacion } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import { formatearNumero } from "../../utils/formato";
import { DIAS_SIN_AVISO, ajusteDeMeta, diasEntre, fraseDeRitmo, ritmo, tendencia } from "../../utils/objetivo";
import AnotarPeso from "./AnotarPeso";
import AvisoDeAjuste from "./AvisoDeAjuste";
import CurvaDelPeso from "./CurvaDelPeso";

/*
  El peso (openspec fitness-progreso-y-cuidado): cerrado no muestra ningun
  numero; se abre con un toque y se cierra al salir de la pestaña. Adentro, el
  promedio, el ritmo, la curva, el objetivo y anotar.
*/

type Props = { dias: Record<string, Anotacion[]>; metas: Metas; hoy: string; /** Cambia cuando se guarda desde afuera. */ version: number; alCambiar: () => void };

function Adentro({ dias, metas, hoy, alCambiar }: Omit<Props, "version">) {
  const [, setVersion] = useState(0);
  const releer = () => {
    setVersion((v) => v + 1);
    alCambiar();
  };
  useEffect(() => {
    const otra = () => setVersion((v) => v + 1);
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, otra);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, otra);
  }, []);

  const pesos = leerPesos();
  const perfil = leerPerfil();
  const descartado = ajusteDescartadoEl();
  const tend = tendencia(pesos);
  const ultima = Object.keys(pesos).sort().at(-1);
  const actual = ultima ? tend[ultima] : null;
  const ajuste = descartado && diasEntre(descartado, hoy) < DIAS_SIN_AVISO ? null : ajusteDeMeta(perfil, metas, dias, pesos, hoy, new Date().getFullYear());

  return (
    <div className="fit-dentro">
      {actual === null ? (
        <p>Todavía no anotaste tu peso. Anotalo acá abajo y vas a ver cómo viene.</p>
      ) : (
        <>
          <p className="fit-n">{(Math.round(actual * 10) / 10).toFixed(1).replace(".", ",")}</p>
          <p>
            kilos, promedio de tus últimos 7 pesos.{" "}
            {perfil ? (
              <>
                Objetivo: {perfil.objetivo}
                {perfil.peso_meta ? ` a ${formatearNumero(perfil.peso_meta)} kg` : ""}. {fraseDeRitmo(perfil.objetivo, actual, ritmo(tend), perfil.peso_meta, hoy)}
              </>
            ) : (
              "Poné tu objetivo y te digo cómo viene el ritmo."
            )}
          </p>
          <CurvaDelPeso pesos={pesos} hoy={hoy} />
        </>
      )}
      <AnotarPeso linea plegado alCambiar={releer} />
      {ajuste && (
        <AvisoDeAjuste
          ajuste={ajuste}
          onAjustada={releer}
          onDejarla={() => {
            descartarAjuste(hoy);
            releer();
          }}
        />
      )}
    </div>
  );
}

export default function TuPeso({ version, ...props }: Props) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  return (
    <section aria-label="Tu peso" className="fit-pesob">
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        onClick={() => {
          setAbierto(!abierto);
          boton.current?.focus({ preventScroll: true });
        }}
      >
        <span>
          Tu peso
          {!abierto && <small>Se ve solo si lo abrís</small>}
        </span>
        <Icono de={abierto ? X : Eye} />
      </button>
      {abierto && <Adentro key={version} {...props} />}
    </section>
  );
}
