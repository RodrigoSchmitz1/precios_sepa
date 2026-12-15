import { useEffect, useState } from "react";
import SemanaDeComidas from "../comidas/Semana";
import { DIAS_DE_MES, DIAS_DE_SEMANA, costoDelPeriodo, diasSeguidos, formatearCosto, periodo } from "../../utils/comidas";
import { fechaLocal, leerDias, leerMetas } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";

/*
  Progreso (openspec seccion-fitness): la semana y el mes de calorias y
  proteinas contra la meta, los dias seguidos anotando y el costo promedio. Un
  dia sin anotaciones no cuenta en los promedios. El peso y el objetivo van en
  openspec objetivo-y-progreso.
*/

export default function Progreso() {
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  // Lo que llego de la cuenta (otro telefono) se vuelve a leer.
  useEffect(() => {
    const releer = () => {
      setDias(leerDias());
      setMetas(leerMetas());
    };
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  const hoy = fechaLocal();
  const seguidos = diasSeguidos(dias, hoy);
  const costo = costoDelPeriodo(dias, hoy, DIAS_DE_MES);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <section aria-label="Días seguidos" className="tarjeta p-4">
          <p className="text-[11px] font-semibold tracking-wider text-tinta-suave uppercase">Racha</p>
          <p className="numero text-3xl font-bold text-tinta leading-tight">{seguidos}</p>
          <p className="text-xs text-tinta-media">{seguidos === 1 ? "día seguido anotando" : "días seguidos anotando"}</p>
        </section>
        <section aria-label="Costo promedio" className="tarjeta p-4">
          <p className="text-[11px] font-semibold tracking-wider text-tinta-suave uppercase">Costo por día</p>
          <p className="numero text-3xl font-bold text-tinta leading-tight">{costo.promedio === null ? "—" : formatearCosto(costo.promedio)}</p>
          <p className="text-xs text-tinta-media">{costo.promedio === null ? "sin anotaciones con precio" : `promedio de ${costo.dias} ${costo.dias === 1 ? "día" : "días"}`}</p>
        </section>
      </div>

      <SemanaDeComidas titulo="Calorías · semana" cuando="esta semana" semana={periodo(dias, hoy, "kcal", DIAS_DE_SEMANA)} nutriente="kcal" meta={metas.kcal} />
      <SemanaDeComidas titulo="Proteínas · semana" cuando="esta semana" semana={periodo(dias, hoy, "proteinas", DIAS_DE_SEMANA)} nutriente="proteinas" meta={metas.proteinas} />
      <SemanaDeComidas titulo="Calorías · mes" cuando="este mes" semana={periodo(dias, hoy, "kcal", DIAS_DE_MES)} nutriente="kcal" meta={metas.kcal} />
      <SemanaDeComidas titulo="Proteínas · mes" cuando="este mes" semana={periodo(dias, hoy, "proteinas", DIAS_DE_MES)} nutriente="proteinas" meta={metas.proteinas} />

      <p className="text-xs text-tinta-suave leading-relaxed">
        Los días sin anotaciones no cuentan en los promedios. Las metas las ponés vos en Hoy.
      </p>
    </div>
  );
}
