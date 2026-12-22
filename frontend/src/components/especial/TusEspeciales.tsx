import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Plane, X } from "lucide-react";
import Icono from "../Icono";
import { useCuenta } from "../../contexto/cuenta";
import {
  crearEspecial,
  consultarActivos,
  FallaEspecial,
  leerMisEspeciales,
  olvidarEspecial,
  recordarEspecial,
  rutaDelEspecial,
  type EspecialGuardado,
} from "../../utils/especial";

/*
  "Gastos especiales" en Mis gastos (openspec gasto-especial): crear uno y la
  lista de los que se crearon o abrieron en este telefono. No suman al mes.
  Solo con el servicio prendido.
*/

const LARGO_NOMBRE = 40;
const LARGO_PARTICIPANTE = 30;
const TOPE_PARTICIPANTES = 30;

function CrearEspecial({ onCancelar }: { onCancelar: () => void }) {
  const { cuenta } = useCuenta();
  const navegar = useNavigate();
  const [nombre, setNombre] = useState("");
  const [personas, setPersonas] = useState<string[]>(() => [cuenta?.nombre?.split(" ")[0] ?? "", "", ""]);
  const [yo, setYo] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const limpias = personas.map((p) => p.trim().replace(/\s+/g, " "));
  const conNombre = limpias.filter(Boolean);
  const repetido = conNombre.find((p, i) => conNombre.findIndex((q) => q.toLocaleLowerCase("es") === p.toLocaleLowerCase("es")) !== i);
  const completo = nombre.trim() !== "" && conNombre.length >= 2 && !repetido && limpias[yo] !== "";

  async function crear() {
    if (!completo || ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      const r = await crearEspecial(nombre.trim(), conNombre);
      const miNombre = limpias[yo].toLocaleLowerCase("es");
      const mio = r.especial.participantes.find((p) => p.nombre.toLocaleLowerCase("es") === miNombre);
      recordarEspecial({ id: r.id, clave: r.clave, nombre: r.especial.nombre, yo: mio?.id ?? null, cerrado: false });
      navegar(rutaDelEspecial(r.id, r.clave), { state: { recienCreado: true } });
    } catch (e) {
      setError(e instanceof FallaEspecial ? e.message : "No se pudo crear. Probá de nuevo en un rato.");
      setOcupado(false);
    }
  }

  return (
    <form
      className="grid gap-3 mt-3"
      onSubmit={(e) => {
        e.preventDefault();
        void crear();
      }}
    >
      <label className="grid gap-1 text-sm text-tinta-media">
        Nombre
        <input value={nombre} maxLength={LARGO_NOMBRE} onChange={(e) => setNombre(e.target.value)} className="campo" placeholder="Bariloche 2027, cumple de Juan…" />
      </label>
      <fieldset className="grid gap-2">
        <legend className="text-sm text-tinta-media mb-1">¿Quiénes participan? Marcá cuál sos vos.</legend>
        {personas.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
              name="yo-especial"
              checked={yo === i}
              onChange={() => setYo(i)}
              aria-label={`Soy ${limpias[i] || `la persona ${i + 1}`}`}
              className="size-5 shrink-0 accent-marca"
            />
            <input
              value={p}
              maxLength={LARGO_PARTICIPANTE}
              onChange={(e) => setPersonas(personas.map((x, j) => (j === i ? e.target.value : x)))}
              className="campo min-w-0 flex-1"
              placeholder={i === 0 ? "Tu nombre" : `Persona ${i + 1}`}
              aria-label={`Persona ${i + 1}`}
            />
          </div>
        ))}
        {personas.length < TOPE_PARTICIPANTES && (
          <button type="button" onClick={() => setPersonas([...personas, ""])} className="justify-self-start font-bold text-marca min-h-11 px-1">
            + Sumar otra persona
          </button>
        )}
      </fieldset>
      {repetido && (
        <p role="alert" className="text-sm text-alerta">
          Hay un nombre repetido: «{repetido}».
        </p>
      )}
      <p className="text-xs text-tinta-media">
        Se guarda en el servidor de Changuito y se comparte con un link: quien tenga el link puede verlo y anotar gastos. No hace falta cuenta.
      </p>
      {error && (
        <p role="alert" className="text-sm text-alerta">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!completo || ocupado} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          {ocupado ? "Creando…" : "Crear y compartir"}
        </button>
        <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function TusEspeciales() {
  const [activo, setActivo] = useState(false);
  const [creando, setCreando] = useState(false);
  const [lista, setLista] = useState<EspecialGuardado[]>(() => leerMisEspeciales());
  const [sacando, setSacando] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    void consultarActivos().then((a) => vigente && setActivo(a));
    return () => {
      vigente = false;
    };
  }, []);

  if (!activo) return null;

  return (
    <section aria-labelledby="titulo-especiales" className="tarjeta p-5 sm:p-6 mb-6">
      <h2 id="titulo-especiales" className="flex items-center gap-2 text-lg font-bold text-tinta">
        <Icono de={Plane} tam={20} /> Gastos especiales
      </h2>
      <p className="text-sm text-tinta-media mt-0.5">Un viaje o una salida con amigos, aparte de tus gastos del mes. Cada uno anota lo que pagó y la app dice cómo quedar a mano.</p>
      {lista.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {lista.map((e) => (
            <li key={e.id} className="flex items-center gap-2 rounded-2xl bg-papel-hundido px-3">
              <Link to={rutaDelEspecial(e.id, e.clave)} className="min-w-0 flex-1 min-h-12 flex items-center font-semibold text-tinta">
                <span className="truncate">{e.nombre}</span>
                {e.cerrado && <span className="ml-2 shrink-0 text-xs font-semibold text-tinta-media">Cerrado</span>}
              </Link>
              {sacando === e.id ? (
                <span className="flex items-center gap-1 text-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      olvidarEspecial(e.id);
                      setLista(leerMisEspeciales());
                      setSacando(null);
                    }}
                    className="text-alerta font-bold min-h-11 px-2"
                  >
                    Sacar
                  </button>
                  <button type="button" onClick={() => setSacando(null)} className="text-tinta-media font-semibold min-h-11 px-2">
                    No
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setSacando(e.id)} aria-label={`Sacar ${e.nombre} de este teléfono`} className="text-tinta-media min-h-11 px-2 shrink-0">
                  <Icono de={X} tam={18} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {sacando && <p className="mt-2 text-xs text-tinta-media">Sale de este teléfono; los demás lo siguen viendo con su link.</p>}
      {creando ? (
        <CrearEspecial onCancelar={() => setCreando(false)} />
      ) : (
        <button type="button" onClick={() => setCreando(true)} className="mt-3 w-full fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
          + Nuevo gasto especial
        </button>
      )}
    </section>
  );
}
