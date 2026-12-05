import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import Titular from "../components/Titular";
import { useCuenta } from "../contexto/cuenta";
import * as api from "../api/cuentas";
import { BotonesInicio, PreguntaSubida } from "../components/cuenta/SeccionCuenta";
import { entrarAlHogar, sincronizar, volverAPersonal } from "../utils/sincronizar";
import { leerGastos } from "../utils/gastos";

/*
  Sumarse a un hogar con el link de una invitacion: …/gastos/unirse#c=<codigo>
  (openspec gastos-compartidos). El codigo va en el fragmento: no llega al
  servidor en el pedido de la pagina ni queda en los registros. Se guarda en
  sessionStorage por si el inicio de sesion vuelve con una redireccion.
*/
const CLAVE_CODIGO = "changuito.invitacion.v1";

function leerCodigo(hash: string): string | null {
  const delLink = new URLSearchParams(hash.slice(1)).get("c");
  try {
    if (delLink) {
      window.sessionStorage.setItem(CLAVE_CODIGO, delLink);
      return delLink;
    }
    return window.sessionStorage.getItem(CLAVE_CODIGO);
  } catch {
    return delLink;
  }
}

type Vista =
  | { paso: "cargando" }
  | { paso: "invalida"; mensaje: string }
  | { paso: "preguntar"; invita: string; otroHogar: boolean }
  | { paso: "uniendo" }
  | { paso: "error"; mensaje: string };

export default function UnirsePage() {
  const { activo, cuenta, preguntaSubida, consultar, recargar } = useCuenta();
  // Se vuelve a leer si cambia el fragmento: otro link abierto en la misma pestaña.
  const { hash } = useLocation();
  const [codigo, setCodigo] = useState(() => leerCodigo(hash));
  const [hashLeido, setHashLeido] = useState(hash);
  const [vista, setVista] = useState<Vista>({ paso: "cargando" });
  if (hashLeido !== hash) {
    setHashLeido(hash);
    setCodigo(leerCodigo(hash));
    setVista({ paso: "cargando" });
  }
  const [sumar, setSumar] = useState(false);
  const navegar = useNavigate();
  const uid = cuenta?.uid;

  useEffect(() => consultar(), [consultar]);

  useEffect(() => {
    if (!uid || !codigo || preguntaSubida > 0) return;
    let cancelado = false;
    api
      .verInvitacion(codigo)
      .then((r) => {
        if (cancelado) return;
        setVista(r.valida ? { paso: "preguntar", invita: r.invita, otroHogar: r.otro_hogar } : { paso: "invalida", mensaje: r.mensaje });
      })
      .catch((e) => !cancelado && setVista({ paso: "error", mensaje: e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No hay conexión. Probá de nuevo en un rato." }));
    return () => {
      cancelado = true;
    };
  }, [uid, codigo, preguntaSubida]);

  const anteriores = !cuenta?.hogar ? leerGastos().filter((g) => !g.solo_en_telefono).length : 0;

  const unirse = async () => {
    if (!codigo) return;
    setVista({ paso: "uniendo" });
    try {
      await sincronizar();
      const r = await api.unirse(codigo, sumar && anteriores > 0);
      // Si estaba en otro hogar, lo de ese queda en su cuenta: el telefono vuelve a lo personal antes de entrar al nuevo.
      if (cuenta?.hogar) volverAPersonal();
      entrarAlHogar(r, sumar && anteriores > 0, false);
      try {
        window.sessionStorage.removeItem(CLAVE_CODIGO);
      } catch {
        /* nada */
      }
      recargar();
      navegar("/gastos", { replace: true });
    } catch (e) {
      setVista({ paso: "error", mensaje: e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No hay conexión. Probá de nuevo en un rato." });
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <Titular antetitulo="Mis gastos" compacto>
        Sumarse a un hogar
      </Titular>
      {!codigo ? (
        <p className="text-base text-tinta-media">
          Este link no tiene una invitación. Pedile a quien te invitó que te mande el link de nuevo.
        </p>
      ) : activo === null ? (
        <p className="text-base text-tinta-media">Cargando…</p>
      ) : !activo ? (
        <p className="text-base text-tinta-media">Compartir gastos con el hogar todavía no está activo.</p>
      ) : !cuenta ? (
        <section className="tarjeta p-5 sm:p-6">
          <h2 className="text-lg font-bold text-tinta mb-1">Te invitaron a compartir los gastos de un hogar</h2>
          <p className="text-sm text-tinta-media mb-3">Para sumarte, entrá con tu cuenta.</p>
          <BotonesInicio />
        </section>
      ) : preguntaSubida > 0 ? (
        <PreguntaSubida />
      ) : vista.paso === "cargando" || vista.paso === "uniendo" ? (
        <p className="text-base text-tinta-media">{vista.paso === "uniendo" ? "Sumándote al hogar…" : "Buscando la invitación…"}</p>
      ) : vista.paso === "invalida" || vista.paso === "error" ? (
        <section className="tarjeta p-5 sm:p-6">
          <p role="alert" className="text-base text-tinta">
            {vista.mensaje}
          </p>
          <Link to="/gastos" className="inline-block mt-3 font-semibold text-marca min-h-11">
            Ir a Mis gastos
          </Link>
        </section>
      ) : (
        <section className="tarjeta p-5 sm:p-6 grid gap-3">
          <h2 className="text-lg font-bold text-tinta">¿Te sumás al hogar de {vista.invita}?</h2>
          <p className="text-sm text-tinta-media leading-relaxed">
            Van a ver los mismos gastos y la app va a llevar quién pagó y cuánto le debe uno al otro.
          </p>
          {vista.otroHogar && (
            <p role="status" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
              Ya estás en otro hogar: al sumarte a este, salís de ese. Los gastos que cargaste allá te quedan en tu cuenta.
            </p>
          )}
          {anteriores > 0 && (
            <label className="flex items-start gap-3 text-sm text-tinta">
              <input type="checkbox" className="mt-0.5 w-5 h-5" checked={sumar} onChange={(e) => setSumar(e.target.checked)} />
              Sumar mis {anteriores} gastos anteriores al hogar (quedan con "Pagó {cuenta.nombre}" y a mi cargo)
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void unirse()} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
              Sí, sumarme
            </button>
            <Link to="/gastos" className="inline-flex items-center text-tinta-media font-semibold min-h-12 px-3">
              Ahora no
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
