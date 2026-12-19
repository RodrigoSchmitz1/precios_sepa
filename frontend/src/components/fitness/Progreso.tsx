import { useEffect, useState } from "react";
import SemanaDeComidas from "../comidas/Semana";
import { DIAS_DE_MES, DIAS_DE_SEMANA, costoDelPeriodo, diasSeguidos, formatearCosto, periodo } from "../../utils/comidas";
import { ajusteDescartadoEl, correrDia, descartarAjuste, fechaLocal, leerDias, leerMetas, leerPerfil, leerPesos } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import { formatearNumero } from "../../utils/formato";
import { DIAS_SIN_AVISO, ajusteDeMeta, diasEntre, fraseDeRitmo, ritmo, tendencia, type Perfil, type Pesos } from "../../utils/objetivo";
import FocoDeLaSemana from "../ayudante/FocoDeLaSemana";
import AnotarPeso from "./AnotarPeso";
import AvisoDeAjuste from "./AvisoDeAjuste";
import ObjetivoYPerfil from "./ObjetivoYPerfil";

/*
  Progreso (openspec seccion-fitness): la semana y el mes de calorias y
  proteinas contra la meta, los dias seguidos anotando y el costo promedio. Un
  dia sin anotaciones no cuenta en los promedios.
  Arriba, el peso y el objetivo (openspec objetivo-y-progreso): la linea del
  peso con su tendencia, el ritmo por semana y cuando se llegaria a la meta.
*/

const ANCHO = 280;
const ALTO = 110;
const DIAS_DEL_GRAFICO = 60;

/** Los pesos sueltos (puntos) y la tendencia (linea) de los ultimos 60 dias. */
function LineaDelPeso({ pesos, hoy }: { pesos: Pesos; hoy: string }) {
  const tend = tendencia(pesos);
  const desde = diasAntes(hoy, DIAS_DEL_GRAFICO - 1);
  const fechas = Object.keys(pesos).filter((f) => f >= desde && f <= hoy).sort();
  if (fechas.length === 0) return null;
  const valores = fechas.flatMap((f) => [pesos[f], tend[f]]);
  const minimo = Math.floor(Math.min(...valores) - 0.5);
  const maximo = Math.ceil(Math.max(...valores) + 0.5);
  const primera = fechas[0];
  const span = Math.max(diasEntre(primera, hoy), 1);
  const x = (f: string) => 8 + (diasEntre(primera, f) / span) * (ANCHO - 16);
  const y = (v: number) => 8 + (1 - (v - minimo) / Math.max(maximo - minimo, 1)) * (ALTO - 16);
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} className="w-full h-auto text-marca" role="img" aria-label={`Tu peso: ${fechas.length} ${fechas.length === 1 ? "día anotado" : "días anotados"}, de ${formatearNumero(minimo)} a ${formatearNumero(maximo)} kg`}>
      <text x="2" y="10" className="fill-tinta-suave" fontSize="9">
        {formatearNumero(maximo)}
      </text>
      <text x="2" y={ALTO - 2} className="fill-tinta-suave" fontSize="9">
        {formatearNumero(minimo)}
      </text>
      {fechas.length > 1 && <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" points={fechas.map((f) => `${x(f)},${y(tend[f])}`).join(" ")} data-testid="linea-de-tendencia" />}
      {fechas.map((f) => (
        <circle key={f} cx={x(f)} cy={y(pesos[f])} r="2.5" className="fill-tinta-suave" data-testid="punto-de-peso" />
      ))}
    </svg>
  );
}

const diasAntes = (fecha: string, dias: number) => correrDia(fecha, -dias);

function TuPeso({ pesos, perfil, hoy, onAbrir, alCambiar }: { pesos: Pesos; perfil: Perfil | null; hoy: string; onAbrir: () => void; alCambiar: () => void }) {
  const tend = tendencia(pesos);
  const ultima = Object.keys(pesos).sort().at(-1);
  const actual = ultima ? tend[ultima] : null;
  const ritmoSemanal = ritmo(tend);
  const abrir = (
    <button type="button" onClick={onAbrir} className="text-sm font-bold text-marca underline underline-offset-2 py-1.5">
      {perfil ? "Cambiar objetivo y perfil" : "Poner mi objetivo"}
    </button>
  );
  return (
    <div className="mb-3">
      <AnotarPeso alCambiar={alCambiar} />
      {ultima && actual !== null && (
        <section aria-label="Tu peso" className="tarjeta p-4 mb-3">
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <h2 className="text-base font-bold text-tinta">Tu peso</h2>
            <p className="numero text-2xl font-bold text-tinta">
              {formatearNumero(Math.round(actual * 10) / 10)}
              <span className="text-xs font-medium text-tinta-suave"> kg de tendencia</span>
            </p>
          </div>
          <LineaDelPeso pesos={pesos} hoy={hoy} />
          <p className="text-xs text-tinta-suave mt-1">La línea es la tendencia: el promedio de tus últimos 7 pesos. Los puntos son cada día.</p>
          {perfil && (
            <p className="text-sm text-tinta mt-2">
              <b>{perfil.objetivo === "bajar" ? "Objetivo: bajar" : perfil.objetivo === "subir" ? "Objetivo: subir" : "Objetivo: mantener"}</b>
              {perfil.peso_meta ? ` a ${formatearNumero(perfil.peso_meta)} kg` : ""}. {fraseDeRitmo(perfil.objetivo, actual, ritmoSemanal, perfil.peso_meta, hoy)}
            </p>
          )}
          {!perfil && <p className="text-sm text-tinta-media mt-2">Poné tu objetivo y te digo cómo viene el ritmo.</p>}
          {abrir}
        </section>
      )}
      {!ultima && <div>{abrir}</div>}
    </div>
  );
}

export default function Progreso() {
  const [dias, setDias] = useState(leerDias);
  const [metas, setMetas] = useState(leerMetas);
  const [pesos, setPesos] = useState(leerPesos);
  const [perfil, setPerfil] = useState(leerPerfil);
  const [descartado, setDescartado] = useState(ajusteDescartadoEl);
  const [formulario, setFormulario] = useState(false);
  const releerPeso = () => {
    setPesos(leerPesos());
    setPerfil(leerPerfil());
    setMetas(leerMetas());
  };
  // Lo que llego de la cuenta (otro telefono) se vuelve a leer.
  useEffect(() => {
    const releer = () => {
      setDias(leerDias());
      setMetas(leerMetas());
      setPesos(leerPesos());
      setPerfil(leerPerfil());
      setDescartado(ajusteDescartadoEl());
    };
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  const hoy = fechaLocal();
  const seguidos = diasSeguidos(dias, hoy);
  const costo = costoDelPeriodo(dias, hoy, DIAS_DE_MES);
  const ajuste = descartado && diasEntre(descartado, hoy) < DIAS_SIN_AVISO ? null : ajusteDeMeta(perfil, metas, dias, pesos, hoy, new Date().getFullYear());

  return (
    <div>
      <TuPeso pesos={pesos} perfil={perfil} hoy={hoy} onAbrir={() => setFormulario(!formulario)} alCambiar={releerPeso} />
      {formulario && <ObjetivoYPerfil onGuardado={releerPeso} onCerrar={() => setFormulario(false)} />}
      {ajuste && (
        <AvisoDeAjuste
          ajuste={ajuste}
          onAjustada={releerPeso}
          onDejarla={() => {
            descartarAjuste(hoy);
            setDescartado(hoy);
          }}
        />
      )}

      <FocoDeLaSemana />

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
        Los días sin anotaciones no cuentan en los promedios. Las metas las ponés vos en Hoy, o las aceptás de una sugerencia.
      </p>
    </div>
  );
}
