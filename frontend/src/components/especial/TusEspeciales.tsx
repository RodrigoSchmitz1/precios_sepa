import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Plane, X } from "lucide-react";
import Icono from "../Icono";
import { consultarActivos, leerMisEspeciales, olvidarEspecial, rutaDelEspecial, type EspecialGuardado } from "../../utils/especial";

/*
  "Gastos especiales" en Mis gastos (openspec gasto-especial): crear uno y la
  lista de los que se crearon o abrieron en este telefono. No suman al mes.
  Solo con el servicio prendido.
*/

export default function TusEspeciales() {
  const [activo, setActivo] = useState(false);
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
                {e.cerrado && <span className="ml-2 shrink-0 text-xs font-semibold text-tinta-media">Terminado</span>}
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
      <Link to="/especial/nuevo" className="mt-3 flex w-full items-center justify-center fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
        + Nuevo gasto especial
      </Link>
    </section>
  );
}
