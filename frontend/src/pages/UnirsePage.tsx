import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Share } from "lucide-react";
import * as api from "../api/cuentas";
import { BotonesInicio, PreguntaSubida } from "../components/cuenta/SeccionCuenta";
import { Arriba, BOTON_BLANCO } from "../components/especial/comunes";
import Casa from "../components/hogar/Casa";
import Icono from "../components/Icono";
import { useCuenta } from "../contexto/cuenta";
import { etiquetaDeLaCasa } from "../utils/casa";
import { leerGastos } from "../utils/gastos";
import { useSinBarra } from "../utils/pantallaSola";
import { entrarAlHogar, sincronizar, volverAPersonal } from "../utils/sincronizar";
import { listarConY } from "../utils/texto";

/*
  Sumarse a un hogar con el link de una invitacion: …/gastos/unirse#c=<codigo>
  (openspec gastos-compartidos y cuentas-compartidas-con-estilo-nuevo). El codigo
  va en el fragmento: no llega al servidor en el pedido de la pagina ni queda en
  los registros. Se guarda en sessionStorage por si el inicio de sesion vuelve
  con una redireccion. La ventana propia se prende recien cuando el servidor
  confirma.
*/
const CLAVE_CODIGO = "changuito.invitacion.v1";
const PEDIDO = "La invitación al hogar de Changuito no me funcionó. ¿Me mandás otra?";
const SIN_RED = "No hay conexión. Probá de nuevo en un rato.";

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

function olvidarCodigo(): void {
  try {
    window.sessionStorage.removeItem(CLAVE_CODIGO);
  } catch {
    /* nada */
  }
}

type Vista =
  | { paso: "cargando" }
  | { paso: "invalida"; motivo: string; mensaje: string }
  | { paso: "preguntar"; invita: string; miembros: number; otroHogar: boolean; uniendo?: boolean; error?: string }
  | { paso: "adentro"; otros: string[]; sumados: number }
  | { paso: "error"; mensaje: string };

/** La casa arriba, el texto y, al pie, los botones. */
function Noche({ luces = [], etiqueta = etiquetaDeLaCasa([]), titulo, children, pie }: { luces?: string[]; etiqueta?: string; titulo: string; children?: ReactNode; pie?: ReactNode }) {
  return (
    <section className="nochecita mx-auto flex min-h-dvh max-w-xl flex-col sm:min-h-[40rem] sm:rounded-[26px]">
      <Arriba />
      <div className="flex flex-1 flex-col px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <Casa luces={luces} etiqueta={etiqueta} />
        <h1 tabIndex={-1} className="mt-5 text-balance text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] [@media(max-height:760px)]:text-[29px]">
          {titulo}
        </h1>
        {children}
        {pie && <div className="mt-auto grid gap-2 pt-6">{pie}</div>}
      </div>
    </section>
  );
}

const Texto = ({ children }: { children: ReactNode }) => <p className="mt-3 max-w-[34ch] font-semibold">{children}</p>;
const irAGastos = (
  <Link to="/gastos" className="flex min-h-12 items-center justify-center font-bold">
    Ir a Gastos
  </Link>
);
const pedirOtra = (
  <a href={`https://wa.me/?text=${encodeURIComponent(PEDIDO)}`} target="_blank" rel="noreferrer" className={BOTON_BLANCO}>
    <Icono de={Share} />
    Pedir otra por WhatsApp
  </a>
);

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
  const [intento, setIntento] = useState(0);
  const uid = cuenta?.uid;
  useSinBarra();

  useEffect(() => consultar(), [consultar]);

  useEffect(() => {
    if (!uid || !codigo || preguntaSubida > 0) return;
    let cancelado = false;
    api
      .verInvitacion(codigo)
      .then((r) => {
        if (cancelado) return;
        setVista(r.valida ? { paso: "preguntar", invita: r.invita, miembros: r.miembros, otroHogar: r.otro_hogar } : { paso: "invalida", motivo: r.motivo, mensaje: r.mensaje });
      })
      .catch((e) => !cancelado && setVista({ paso: "error", mensaje: e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : SIN_RED }));
    return () => {
      cancelado = true;
    };
  }, [uid, codigo, preguntaSubida, intento]);

  const anteriores = !cuenta?.hogar ? leerGastos().filter((g) => !g.solo_en_telefono).length : 0;

  const unirse = async () => {
    if (!codigo || vista.paso !== "preguntar") return;
    const antes = vista;
    const sumados = sumar ? anteriores : 0;
    setVista({ ...antes, uniendo: true, error: undefined });
    try {
      await sincronizar();
      const r = await api.unirse(codigo, sumados > 0);
      // Si estaba en otro hogar, lo de ese queda en su cuenta: el telefono vuelve a lo personal antes de entrar al nuevo.
      if (cuenta?.hogar) volverAPersonal();
      entrarAlHogar(r, sumados > 0, false);
      olvidarCodigo();
      setVista({ paso: "adentro", otros: (r.hogar?.miembros ?? []).filter((m) => m.uid !== r.uid).map((m) => m.nombre), sumados });
      recargar();
    } catch (e) {
      // Una invitacion que dejo de servir mientras tanto se dice como tal.
      if (e instanceof api.FallaCuenta && e.estado === 409 && ["usada", "vencida", "anulada", "no_existe", "lleno", "ya_sos_miembro"].includes(e.motivo)) {
        setVista({ paso: "invalida", motivo: e.motivo, mensaje: e.message });
        return;
      }
      setVista({ ...antes, uniendo: false, error: e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : SIN_RED });
    }
  };

  if (!codigo) {
    return (
      <Noche titulo="Este link no tiene una invitación" pie={<>{pedirOtra}{irAGastos}</>}>
        <Texto>Pedile a quien te invitó que te mande el link de nuevo.</Texto>
      </Noche>
    );
  }
  if (vista.paso === "adentro") {
    const otros = vista.otros;
    const todos = [...otros, "vos"];
    return (
      <Noche
        luces={[...otros, cuenta?.nombre ?? "vos"]}
        etiqueta={etiquetaDeLaCasa(todos)}
        titulo="Ya estás en casa"
        pie={
          <Link to="/gastos" replace className={BOTON_BLANCO}>
            Ver los gastos del hogar
          </Link>
        }
      >
        <Texto>
          {vista.sumados > 0
            ? `${listarConY(otros)} ya ${otros.length === 1 ? "ve" : "ven"} tus ${vista.sumados} gastos, y vos los de ${otros.length === 1 ? otros[0] : "ellos"}.`
            : todos.length === 2
              ? `Desde ahora, lo que anotes lo ven los dos.`
              : `Desde ahora, lo que anotes lo ven los ${NUMEROS[todos.length] ?? todos.length}.`}
        </Texto>
      </Noche>
    );
  }
  if (activo === null) return <Noche titulo="Cargando…" />;
  if (!activo) return <Noche titulo="Compartir gastos con el hogar todavía no está activo." pie={irAGastos} />;
  if (!cuenta) {
    return (
      <Noche titulo="Te invitaron a un hogar" pie={<div className="rounded-[19px] bg-papel p-3 text-tinta"><BotonesInicio /></div>}>
        <Texto>Anotan los gastos entre todos y la app dice quién le debe a quién. Para sumarte, entrá con tu cuenta.</Texto>
      </Noche>
    );
  }
  if (preguntaSubida > 0) {
    return (
      <Noche titulo="Antes de sumarte">
        <div className="mt-3 text-tinta">
          <PreguntaSubida />
        </div>
      </Noche>
    );
  }
  if (vista.paso === "cargando") return <Noche titulo="Buscando la invitación…" />;
  if (vista.paso === "error") {
    return (
      <Noche
        titulo="No pudimos ver la invitación"
        pie={
          <>
            <button
              type="button"
              onClick={() => {
                setVista({ paso: "cargando" });
                setIntento((n) => n + 1);
              }}
              className={BOTON_BLANCO}
            >
              Probar de nuevo
            </button>
            {irAGastos}
          </>
        }
      >
        <p role="alert" className="mt-3 font-semibold">
          {vista.mensaje}
        </p>
      </Noche>
    );
  }
  if (vista.paso === "invalida") {
    if (vista.motivo === "ya_sos_miembro") {
      return (
        <Noche
          titulo="Ya estás en este hogar"
          pie={
            <Link to="/gastos" className={BOTON_BLANCO}>
              Ir a los gastos del hogar
            </Link>
          }
        />
      );
    }
    if (vista.motivo === "lleno") {
      return (
        <Noche titulo="En este hogar no hay lugar" pie={irAGastos}>
          <Texto>{vista.mensaje}</Texto>
        </Noche>
      );
    }
    // El mensaje de la API: la primera oracion es el titulo y el resto lo explica.
    const corte = vista.mensaje.indexOf(". ");
    return (
      <Noche titulo={corte < 0 ? vista.mensaje : vista.mensaje.slice(0, corte)} pie={<>{pedirOtra}{irAGastos}</>}>
        <Texto>{corte < 0 ? "Pedí otra y entrás." : vista.mensaje.slice(corte + 2)}</Texto>
      </Noche>
    );
  }
  const luces = [vista.invita, ...Array<string>(Math.max(0, vista.miembros - 1)).fill("")];
  return (
    <Noche
      luces={luces}
      etiqueta={luces.length === 1 ? etiquetaDeLaCasa([vista.invita]) : `Una casa con luz en ${luces.length} ventanas, una es la de ${vista.invita}`}
      titulo={`¿Te sumás al hogar de ${vista.invita}?`}
      pie={
        <>
          {vista.error && (
            <p role="alert" className="rounded-2xl bg-white p-3 text-sm font-semibold text-[#14122b]">
              {vista.error}
            </p>
          )}
          {anteriores > 0 && (
            <button type="button" role="switch" aria-checked={sumar} onClick={() => setSumar(!sumar)} className="flex min-h-16 w-full items-center gap-3.5 rounded-[17px] bg-white/10 py-2.5 pl-4 pr-3.5 text-left font-bold leading-tight">
              <span className="flex-1">
                Llevar mis {anteriores} gastos
                <small className="mt-0.5 block text-sm font-medium">
                  {sumar ? `Quedan con "Pagó ${cuenta.nombre}" y a tu cargo` : "Si no, quedan solo para vos"}
                </small>
              </span>
              <span aria-hidden="true" className={`flex h-8 w-[52px] shrink-0 rounded-2xl p-[3px] ${sumar ? "bg-[#8570ff]" : "bg-white/30"}`}>
                <span className={`size-[26px] rounded-full bg-white transition-transform motion-reduce:transition-none ${sumar ? "translate-x-5" : ""}`} />
              </span>
            </button>
          )}
          <button type="button" disabled={vista.uniendo} onClick={() => void unirse()} className={BOTON_BLANCO}>
            {vista.uniendo ? "Sumándote al hogar…" : "Sumarme"}
          </button>
          <Link to="/gastos" className="flex min-h-12 items-center justify-center font-bold">
            Ahora no
          </Link>
        </>
      }
    >
      <Texto>Anotan los gastos entre todos y la app dice quién le debe a quién.</Texto>
      {vista.otroHogar && (
        <p role="status" className="mt-3 rounded-[15px] bg-[#ffc83d] px-4 py-3 text-[15px] font-bold leading-tight text-[#14122b]">
          Ya estás en otro hogar: al sumarte a este, salís de ese. Los gastos que cargaste allá te quedan en tu cuenta.
        </p>
      )}
    </Noche>
  );
}

const NUMEROS: Record<number, string> = { 3: "tres", 4: "cuatro", 5: "cinco", 6: "seis", 7: "siete", 8: "ocho" };
