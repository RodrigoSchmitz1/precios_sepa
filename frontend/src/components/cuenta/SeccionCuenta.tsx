import { useState } from "react";
import { Link } from "react-router";
import { BOTON_BLANCO } from "../especial/comunes";
import { useCuenta } from "../../contexto/cuenta";
import * as api from "../../api/cuentas";
import { appleListo, type Proveedor } from "../../utils/sesion";
import { aplicarResumen } from "../../utils/sincronizar";
import { TEXTO_ESTUDIOS, VERSION_TEXTO_ESTUDIOS } from "../../utils/textoEstudios";

/*
  La sección Cuenta (openspec gastos-compartidos): en Mis gastos y desde el
  menu Mas. Sin sesion, Google y Apple con el mismo peso; con sesion, el nombre,
  los estudios (apagados), cerrar sesion y borrar la cuenta.
*/

/** "5 de diciembre a las 12:21", en hora argentina; null si la fecha no se entiende. */
function fechaYHora(iso: string | null | undefined): string | null {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  const zona = { timeZone: "America/Argentina/Buenos_Aires" } as const;
  const dia = d.toLocaleDateString("es-AR", { ...zona, day: "numeric", month: "long" });
  const hora = d.toLocaleTimeString("es-AR", { ...zona, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${dia} a las ${hora}`;
}

/** "Continuar con Google" y "Continuar con Apple", con la misma jerarquia. */
/** `claro`: botones blancos, uno debajo del otro, sobre el fondo de noche de la invitacion. */
/** `sinAviso`: cuando la pantalla ya muestra el aviso de la cuenta. */
export function BotonesInicio({ claro = false, sinAviso = false }: { claro?: boolean; sinAviso?: boolean }) {
  const { iniciar, ocupado, aviso } = useCuenta();
  // Sin logos por ahora: los oficiales de Google y Apple llegan con la app (otro change).
  const boton = (proveedor: Proveedor, texto: string) => (
    <button
      type="button"
      disabled={ocupado}
      onClick={() => void iniciar(proveedor)}
      className={claro ? BOTON_BLANCO : "flex-1 min-w-[12rem] inline-flex items-center justify-center gap-2 rounded-2xl border border-linea-fuerte bg-papel min-h-12 px-4 text-base font-bold text-tinta hover:border-marca disabled:opacity-60"}
    >
      {texto}
    </button>
  );
  return (
    <div className={claro ? "grid gap-2" : "flex flex-wrap gap-2"}>
      {boton("google", "Continuar con Google")}
      {appleListo() && boton("apple", "Continuar con Apple")}
      {aviso && !sinAviso && (
        <p role="alert" className="w-full rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
          {aviso}
        </p>
      )}
    </div>
  );
}

export default function SeccionCuenta() {
  const { activo, cuenta, ocupado, aviso, cerrarAviso, cerrarSesion, borrarCuenta, recargar } = useCuenta();
  const [cerrando, setCerrando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [editandoNombre, setEditandoNombre] = useState(false);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<string | null>(null);
  // La casilla de los estudios se guarda al tocarla: sin boton, asi que dice que se guardo y cuando.
  const [guardandoEstudios, setGuardandoEstudios] = useState(false);
  const [ultimaDecision, setUltimaDecision] = useState<{ acepta: boolean; fecha: string | null } | null>(null);
  const [verEstudios, setVerEstudios] = useState(false);
  if (activo !== true) return null;

  const llamar = async (accion: () => Promise<api.ResumenCuenta>): Promise<api.ResumenCuenta | null> => {
    setError(null);
    try {
      const r = await accion();
      aplicarResumen(r);
      recargar();
      return r;
    } catch (e) {
      setError(e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No se pudo guardar. Probá de nuevo con conexión.");
      return null;
    }
  };

  const decidirEstudios = async (acepta: boolean) => {
    setGuardandoEstudios(true);
    const r = await llamar(() => api.decidirEstudios(acepta, VERSION_TEXTO_ESTUDIOS));
    if (r) setUltimaDecision({ acepta: r.estudios.acepta, fecha: r.estudios.fecha });
    setGuardandoEstudios(false);
  };

  const estudios = cuenta?.estudios;
  const aceptaVigente = !!estudios?.acepta && estudios.version === VERSION_TEXTO_ESTUDIOS;
  // El texto de esta version de la app tiene que ser el que la API considera vigente.
  const textoAlDia = !cuenta || cuenta.version_texto_estudios === VERSION_TEXTO_ESTUDIOS;
  const decision = ultimaDecision ?? (estudios?.fecha ? { acepta: aceptaVigente, fecha: estudios.fecha } : null);
  const cuando = fechaYHora(decision?.fecha);
  // Ya aceptado (con el texto vigente), el permiso no ocupa lugar: queda plegado en una linea
  // y se abre para sacarlo (pedido de Rodrigo del 05-12). Recien tocado, queda abierto para ver
  // que se guardo; si el texto cambio, tambien, porque hay que leerlo de nuevo.
  const estudiosPlegados = aceptaVigente && textoAlDia && ultimaDecision === null && !verEstudios;

  return (
    <section id="cuenta" aria-labelledby="titulo-cuenta" className="tarjeta p-5 sm:p-6 mb-4 scroll-mt-24">
      <h2 id="titulo-cuenta" className="text-base font-bold text-tinta mb-2">
        Tu cuenta
      </h2>
      {aviso && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-3 flex justify-between gap-2">
          {aviso}
          <button type="button" onClick={cerrarAviso} aria-label="Cerrar el aviso" className="font-bold px-1">
            ✕
          </button>
        </p>
      )}
      {hecho && (
        <p role="status" className="rounded-2xl bg-ahorro-tenue text-tinta text-sm p-3 mb-3">
          {hecho}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-3">
          {error}
        </p>
      )}

      {!cuenta ? (
        <>
          <p className="text-sm text-tinta-media leading-relaxed mb-3">
            Con una cuenta, tus gastos se guardan en la nube y los podés compartir con tu hogar. Buscar precios, las promos y cargar gastos en el
            teléfono no la necesitan.
          </p>
          <BotonesInicio sinAviso />
          {ocupado && (
            <p role="status" className="mt-2 text-sm text-tinta-media">
              Entrando…
            </p>
          )}
        </>
      ) : (
        <div className="grid gap-4">
          <div>
            <p className="text-sm text-tinta-media">Entraste como</p>
            {editandoNombre ? (
              <form
                className="mt-1 flex flex-wrap gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await llamar(() => api.cambiarNombre(nombre))) setEditandoNombre(false);
                }}
              >
                <input value={nombre} maxLength={40} onChange={(e) => setNombre(e.target.value)} className="campo flex-1 min-w-0" aria-label="Tu nombre" />
                <button type="submit" disabled={!nombre.trim()} className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50">
                  Guardar
                </button>
                <button type="button" onClick={() => setEditandoNombre(false)} className="text-tinta-media font-semibold min-h-11 px-2">
                  Cancelar
                </button>
              </form>
            ) : (
              <p className="flex flex-wrap items-baseline gap-2">
                <strong className="text-lg text-tinta">{cuenta.nombre}</strong>
                <button
                  type="button"
                  onClick={() => {
                    setNombre(cuenta.nombre);
                    setEditandoNombre(true);
                  }}
                  className="text-sm font-semibold text-marca min-h-11"
                >
                  Cambiar mi nombre
                </button>
              </p>
            )}
            <p className="text-xs text-tinta-suave">Es el nombre que ven los demás en tu hogar.</p>
          </div>

          {estudiosPlegados ? (
            <div className="rounded-2xl border border-linea px-3 py-1 flex flex-wrap items-center justify-between gap-x-3">
              <p className="text-sm text-tinta-media py-2">✓ Tus gastos suman a los estudios de Changuito.</p>
              <button type="button" aria-expanded="false" onClick={() => setVerEstudios(true)} className="text-sm font-semibold text-marca min-h-11">
                Ver o sacar el permiso
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-linea p-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 w-5 h-5 shrink-0"
                  checked={decision?.acepta ?? aceptaVigente}
                  disabled={ocupado || guardandoEstudios || !textoAlDia}
                  onChange={(e) => void decidirEstudios(e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-bold text-tinta">Sumar mis gastos a los estudios de Changuito</span>
                  <span className="block text-sm text-tinta-media leading-relaxed mt-1">{TEXTO_ESTUDIOS}</span>
                  <Link to="/privacidad#estudios" className="py-1 text-sm font-semibold text-marca">
                    Cómo funcionan los estudios
                  </Link>
                </span>
              </label>
              <p role="status" aria-live="polite" className="mt-2 text-sm text-tinta-media">
                {guardandoEstudios
                  ? "Guardando…"
                  : decision?.acepta
                    ? `✓ Activado${cuando ? ` el ${cuando}` : ""}. Se guarda solo; podés sacarlo cuando quieras.`
                    : decision
                      ? "Apagado: tus gastos no se usan en los estudios."
                      : null}
              </p>
              {estudios?.acepta && !aceptaVigente && (
                <p role="status" className="mt-2 text-sm text-tinta">
                  El texto de los estudios cambió: leelo y volvé a activarlo si estás de acuerdo. Mientras tanto, tus gastos no se usan.
                </p>
              )}
              {!textoAlDia && <p className="mt-2 text-xs text-tinta-suave">Actualizá la app para ver el texto vigente.</p>}
              {verEstudios && ultimaDecision === null && (
                <button type="button" aria-expanded="true" onClick={() => setVerEstudios(false)} className="mt-1 text-sm font-semibold text-marca min-h-11">
                  Ocultar
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {cerrando ? (
              <div className="grid gap-2 w-full">
                <p className="text-sm text-tinta">¿Dejás una copia de tus gastos en este teléfono? En tu cuenta quedan igual.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={ocupado} onClick={() => void cerrarSesion(true).then(() => setCerrando(false))} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
                    Sí, dejar una copia
                  </button>
                  <button type="button" disabled={ocupado} onClick={() => void cerrarSesion(false).then(() => setCerrando(false))} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
                    No, borrarlos del teléfono
                  </button>
                  <button type="button" onClick={() => setCerrando(false)} className="text-tinta-media font-semibold min-h-11 px-2">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setCerrando(true)} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
                Cerrar sesión
              </button>
            )}
          </div>

          <div>
            {borrando ? (
              <div role="alertdialog" aria-label="Borrar mi cuenta" className="rounded-2xl bg-alerta-tenue p-3 grid gap-2">
                <p className="text-sm text-tinta leading-relaxed">
                  <strong>¿Borrar tu cuenta?</strong> Se borran tu cuenta, los gastos que cargaste (en la nube y en este teléfono), tu consentimiento
                  de los estudios y tu lugar en el hogar. En el hogar, los gastos que cargaron otros quedan, con "Ex miembro" en lugar de tu nombre.
                  No se puede deshacer.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={async () => {
                      setError(null);
                      try {
                        setHecho(await borrarCuenta());
                        setBorrando(false);
                      } catch (e) {
                        setError(e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No se pudo borrar ahora. Probá de nuevo con conexión.");
                      }
                    }}
                    className="bg-alerta text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50"
                  >
                    Sí, borrar mi cuenta
                  </button>
                  <button type="button" onClick={() => setBorrando(false)} className="text-tinta-media font-semibold min-h-11 px-2">
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setBorrando(true)} className="text-alerta text-sm font-semibold min-h-11 px-1">
                Borrar mi cuenta
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** "¿Subís tus 12 gastos a tu cuenta?": la primera vez que se entra en un telefono con gastos. */
export function PreguntaSubida() {
  const { preguntaSubida, responderSubida, cuenta } = useCuenta();
  if (preguntaSubida === 0 || !cuenta) return null;
  return (
    <section role="dialog" aria-labelledby="titulo-subida" className="tarjeta p-5 sm:p-6 mb-4 border-2 border-marca">
      <h2 id="titulo-subida" className="text-base font-bold text-tinta">
        ¿Subís {preguntaSubida === 1 ? "tu gasto" : `tus ${preguntaSubida} gastos`} a tu cuenta?
      </h2>
      <p className="text-sm text-tinta-media mt-1 leading-relaxed">
        Así {preguntaSubida === 1 ? "lo" : "los"} ves en cualquier teléfono donde entres. Si no, {preguntaSubida === 1 ? "queda" : "quedan"} solo en este
        teléfono.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => responderSubida(true)} className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4">
          Sí, subirlos
        </button>
        <button type="button" onClick={() => responderSubida(false)} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
          No, solo en este teléfono
        </button>
      </div>
    </section>
  );
}
