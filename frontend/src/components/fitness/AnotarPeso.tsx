import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import Icono from "../Icono";
import { anotarPeso, fechaLocal, leerPesos } from "../../utils/comidasGuardadas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import { formatearNumero } from "../../utils/formato";
import { leerPeso, PESO_MAXIMO, PESO_MINIMO } from "../../utils/objetivo";

/*
  Anotar el peso del dia (openspec objetivo-y-progreso). Un segundo peso del
  mismo dia reemplaza al primero. Se usa en Hoy y en Progreso.
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";

/** plegado: el campo se abre con un boton (en Hoy, para no ocupar lugar). linea: como renglon (en "Tu peso"). */
export default function AnotarPeso({ alCambiar, plegado = false, linea = false }: { alCambiar?: () => void; plegado?: boolean; linea?: boolean }) {
  const [pesos, setPesos] = useState(leerPesos);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cambiando, setCambiando] = useState(false);
  const [abierto, setAbierto] = useState(!plegado);
  const hoy = fechaLocal();
  const deHoy = pesos[hoy];

  useEffect(() => {
    const releer = () => setPesos(leerPesos());
    window.addEventListener(EVENTO_COMIDAS_REMOTAS, releer);
    return () => window.removeEventListener(EVENTO_COMIDAS_REMOTAS, releer);
  }, []);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const kg = leerPeso(texto);
    if (kg === null) {
      setError(`El peso va de ${PESO_MINIMO} a ${PESO_MAXIMO} kg, con un decimal.`);
      return;
    }
    const guardado = anotarPeso(hoy, kg);
    setError(guardado ? null : "El navegador no deja guardar: el peso se pierde al cerrar la página.");
    setPesos(leerPesos());
    setTexto("");
    setCambiando(false);
    setAbierto(!plegado);
    alCambiar?.();
  };

  const mostrarCampo = (deHoy === undefined && abierto) || cambiando;
  const abrir = () => (deHoy !== undefined ? setCambiando(true) : setAbierto(true));
  if (linea && !mostrarCampo) {
    return (
      <button type="button" onClick={abrir} className="fit-linea">
        {deHoy !== undefined ? `Hoy: ${formatearNumero(deHoy)} kg. Cambiar` : "Anotar el peso de hoy"}
        <Icono de={Plus} />
      </button>
    );
  }
  return (
    <section aria-label="Tu peso de hoy" className="tarjeta p-4 mb-3">
      <p className="text-[11px] font-semibold tracking-wider text-tinta-suave uppercase">Peso de hoy</p>
      {!mostrarCampo ? (
        <div className="flex items-center justify-between gap-3">
          {deHoy !== undefined ? <p className="numero text-lg font-bold text-tinta">Hoy: {formatearNumero(deHoy)} kg</p> : <p className="text-sm text-tinta-media">Todavía no anotaste tu peso de hoy.</p>}
          <button type="button" onClick={abrir} className="text-sm font-bold text-marca underline underline-offset-2 py-1.5 shrink-0">
            {deHoy !== undefined ? "Cambiar" : "Anotar mi peso"}
          </button>
        </div>
      ) : (
        <form onSubmit={guardar} noValidate aria-label="Anotar peso" className="flex items-end gap-2 mt-1">
          <label className="block min-w-0 flex-1">
            <span className="block text-xs text-tinta-suave mb-1">Peso de hoy (kg)</span>
            <input value={texto} onChange={(e) => setTexto(e.target.value)} inputMode="decimal" name="peso" placeholder="79,5" className={`${CAMPO} w-full`} />
          </label>
          <button type="submit" className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11 shrink-0">
            Anotar peso
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-alerta mt-2">
          {error}
        </p>
      )}
    </section>
  );
}
