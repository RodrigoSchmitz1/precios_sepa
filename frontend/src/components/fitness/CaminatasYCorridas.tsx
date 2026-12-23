import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import Icono from "../Icono";
import { distanciaTexto, kcalDeActividad, kilometros, leerActividad, RITMOS, titulo, type TipoDeActividad } from "../../utils/actividad";
import { anotarActividad, borrarActividad, leerActividades, leerPesos } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import { alientoPorMoverse, EVENTO_FELICITAR } from "../../utils/ayudante/aliento";
import { formatearKcal } from "../../utils/comidas";
import { ultimaFecha } from "../../utils/objetivo";

/*
  Caminatas y corridas del dia (openspec caminatas-y-corridas). Es un dato
  aparte: no cambia la meta ni el total comido.
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta w-full min-h-11";
const NOMBRE: Record<TipoDeActividad, string> = { caminar: "Caminé", correr: "Corrí" };

/** El ritmo de la ultima vez, o uno habitual. */
function ritmoDe(que: TipoDeActividad): [string, string] {
  const ritmo = leerActividades().filter((a) => a.que === que).at(-1)?.ritmo ?? RITMOS[que].habitual;
  return [String(Math.floor(ritmo / 60)), String(ritmo % 60).padStart(2, "0")];
}

export default function CaminatasYCorridas({ fecha }: { fecha: string }) {
  const [actividades, setActividades] = useState(leerActividades);
  const [abierto, setAbierto] = useState(false);
  const [que, setQue] = useState<TipoDeActividad>("caminar");
  const [minutos, setMinutos] = useState("");
  const [[min, seg], setRitmo] = useState<[string, string]>(["", ""]);
  const [error, setError] = useState<string | null>(null);
  const [festejo, setFestejo] = useState<{ fecha: string; texto: string } | null>(null);

  useEffect(() => {
    const releer = () => setActividades(leerActividades());
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  // Se lee en cada dibujo: un peso recien anotado cuenta enseguida.
  const pesos = leerPesos();
  const ultimo = ultimaFecha(pesos);
  const peso = ultimo ? pesos[ultimo] : undefined;
  const delDia = actividades.filter((a) => a.fecha === fecha);

  const elegir = (nuevo: TipoDeActividad) => {
    setQue(nuevo);
    setRitmo(ritmoDe(nuevo));
    setError(null);
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const leido = leerActividad(que, minutos, min, seg);
    if ("motivo" in leido) return setError(leido.motivo);
    const r = anotarActividad({ fecha, que, ...leido, ...(peso !== undefined ? { kg: peso } : {}) });
    if ("motivo" in r) return setError(r.motivo);
    setError(r.guardado ? null : "El navegador no deja guardar: se pierde al cerrar la página.");
    const todas = leerActividades();
    setActividades(todas);
    setFestejo({ fecha, texto: alientoPorMoverse(que, todas.length) });
    window.dispatchEvent(new Event(EVENTO_FELICITAR));
    setMinutos("");
    setAbierto(false);
  };

  return (
    <section aria-label="Caminatas y corridas" className="mb-3">
      {delDia.length > 0 && (
        <div className="tarjeta p-4 mb-2">
          <p className="text-[11px] font-semibold tracking-wider text-tinta-suave uppercase">Caminatas y corridas</p>
          <ul>
            {delDia.map((a) => {
              const kcal = kcalDeActividad(a, peso);
              return (
                <li key={a.id} className="flex items-center gap-2 py-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-tinta">{titulo(a)}</p>
                    <p className="numero text-sm text-tinta-media">
                      {distanciaTexto(kilometros(a))}
                      {kcal !== null && ` · unas ${formatearKcal(kcal)} kcal (estimación)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Borrar: ${titulo(a)}`}
                    onClick={() => {
                      borrarActividad(a.id);
                      setActividades(leerActividades());
                    }}
                    className="w-11 h-11 shrink-0 text-xl text-tinta-media"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-tinta-suave mt-1">
            {peso === undefined && delDia.some((a) => a.kg === undefined) ? "Anotá tu peso para ver las calorías." : "Estimación en terreno llano. No cambia tu meta ni lo que comiste."}
          </p>
        </div>
      )}
      {festejo?.fecha === fecha && delDia.length > 0 && (
        <p role="status" className="text-sm font-bold text-tinta mb-2">
          {festejo.texto}
        </p>
      )}
      {!abierto ? (
        <button
          type="button"
          className="fit-linea"
          onClick={() => {
            setRitmo(ritmoDe(que));
            setAbierto(true);
          }}
        >
          Anotar caminata o corrida
          <Icono de={Plus} />
        </button>
      ) : (
        <form onSubmit={guardar} noValidate aria-label="Anotar caminata o corrida" className="tarjeta p-4 space-y-3">
          <div role="radiogroup" aria-label="Qué hiciste" className="grid grid-cols-2 gap-2">
            {(Object.keys(NOMBRE) as TipoDeActividad[]).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={que === t}
                onClick={() => elegir(t)}
                className={`min-h-11 rounded-xl border text-sm font-bold ${que === t ? "border-marca bg-marca-tenue text-tinta" : "border-linea-fuerte bg-papel text-tinta-media"}`}
              >
                {NOMBRE[t]}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="block text-xs text-tinta-suave mb-1">Tiempo (minutos)</span>
            <input name="minutos" value={minutos} onChange={(e) => setMinutos(e.target.value)} inputMode="numeric" placeholder="30" className={CAMPO} />
          </label>
          <fieldset>
            <legend className="text-xs text-tinta-suave mb-1">Ritmo: cuánto tardás en hacer 1 km</legend>
            <div className="flex items-center gap-2">
              <input aria-label="Minutos por km" value={min} onChange={(e) => setRitmo([e.target.value, seg])} inputMode="numeric" className={CAMPO} />
              <span className="font-bold text-tinta">:</span>
              <input aria-label="Segundos por km" value={seg} onChange={(e) => setRitmo([min, e.target.value])} inputMode="numeric" className={CAMPO} />
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-alerta">
              {error}
            </p>
          )}
          <div className="flex items-center gap-3">
            <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 min-h-11">
              Anotar
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="text-sm font-bold text-tinta underline underline-offset-2 min-h-11">
              Ahora no
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
