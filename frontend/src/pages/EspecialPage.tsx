import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { MoreHorizontal, Plus, Share } from "lucide-react";
import Columnas from "../components/especial/Columnas";
import { Arriba, BOTON_CLARO, BOTON_MARCA, Inicial } from "../components/especial/comunes";
import HojaDelGasto from "../components/especial/HojaDelGasto";
import QuienSos from "../components/especial/QuienSos";
import SumarPersona from "../components/especial/SumarPersona";
import Hoja from "../components/Hoja";
import Icono from "../components/Icono";
import { useHoja } from "../contexto/useHoja";
import { compartir } from "../utils/compartir";
import { textoDeLasCuentas, tonoDe, viajeEnPantalla } from "../utils/especialEnPantalla";
import {
  cambiarEspecial,
  FallaEspecial,
  leerEspecial,
  leerMisEspeciales,
  linkDelEspecial,
  nuevoIdEspecial,
  recordarEspecial,
  type Especial,
  type Operacion,
} from "../utils/especial";
import { fechaEnPalabras, formatearPesos } from "../utils/formato";
import { SEGUNDOS_PARA_DESHACER_ANOTADO } from "../utils/dictado";
import { hoyEnArgentina } from "../utils/gastos";

/*
  Un gasto especial abierto con su link (openspec gasto-especial y
  cuentas-compartidas-con-estilo-nuevo). La clave viene en el # y no se manda al
  pedir la pagina. Sin cuenta: la primera vez se pregunta quien es la persona y
  el telefono lo recuerda.

  Se actualiza al abrir, al volver a la pantalla y con "Actualizar". Un cambio
  que falla deja la hoja como estaba, con el motivo de la API.
*/

/** La clave del #; un # mal formado cuenta como sin clave. */
function leerClave(hash: string): string {
  try {
    return decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return "";
  }
}

type Estado = { tipo: "cargando" } | { tipo: "error"; mensaje: string } | { tipo: "listo"; especial: Especial };
type Aviso = { texto: string; deshacer?: () => void };

export default function EspecialPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const clave = leerClave(location.hash);
  const { hoja, abrir, cerrar } = useHoja();
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [yo, setYo] = useState<string | null>(() => leerMisEspeciales().find((e) => e.id === id)?.yo ?? null);
  const [problema, setProblema] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [cambiandoYo, setCambiandoYo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  const recibir = useCallback(
    (e: Especial) => {
      setEstado({ tipo: "listo", especial: e });
      recordarEspecial({ id: e.id, clave, nombre: e.nombre, cerrado: e.cerrado });
    },
    [clave],
  );

  const cargar = useCallback(async () => {
    if (!clave) {
      setEstado({ tipo: "error", mensaje: "El link no es válido o el gasto especial ya no existe." });
      return;
    }
    try {
      recibir(await leerEspecial(id, clave));
      setProblema(null);
    } catch (e) {
      const mensaje = e instanceof FallaEspecial ? e.message : "No se pudo abrir. Probá de nuevo en un rato.";
      setEstado((actual) => (actual.tipo === "listo" && e instanceof FallaEspecial && e.estado === 0 ? actual : { tipo: "error", mensaje }));
      if (e instanceof FallaEspecial && e.estado === 0) setProblema(mensaje);
    }
  }, [id, clave, recibir]);

  useEffect(() => {
    void Promise.resolve().then(cargar);
    const alVolver = () => document.visibilityState === "visible" && void cargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [cargar]);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), SEGUNDOS_PARA_DESHACER_ANOTADO * 1000);
    return () => clearTimeout(espera);
  }, [aviso]);

  /** Manda una operacion: el gasto especial actualizado, o el motivo por el que no se pudo. */
  const cambiar = async (op: Operacion): Promise<{ especial: Especial } | { falla: string }> => {
    setOcupado(true);
    try {
      const e = await cambiarEspecial(id, clave, op);
      recibir(e);
      setProblema(null);
      return { especial: e };
    } catch (err) {
      return { falla: err instanceof FallaEspecial ? err.message : "No se pudo guardar. Probá de nuevo en un rato." };
    } finally {
      setOcupado(false);
    }
  };
  /** Las que no tienen una hoja donde mostrar el motivo. */
  const cambiarYAvisar = async (op: Operacion) => {
    const r = await cambiar(op);
    if ("falla" in r) setProblema(r.falla);
    return "especial" in r;
  };

  const elegirYo = (quien: string) => {
    setYo(quien);
    setCambiandoYo(false);
    if (estado.tipo === "listo") recordarEspecial({ id, clave, nombre: estado.especial.nombre, yo: quien });
  };

  if (estado.tipo === "cargando") return <p className="py-16 text-center text-tinta-media">Abriendo…</p>;
  if (estado.tipo === "error") {
    return (
      <div className="mx-auto max-w-xl">
        <Arriba />
        <div className="px-5 pt-3">
          <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em]">No pudimos abrirlo</h1>
          <p role="alert" className="mt-3">
            {estado.mensaje}
          </p>
          <Link to="/gastos" className={`${BOTON_CLARO} mt-5`}>
            Ir a Mis gastos
          </Link>
        </div>
      </div>
    );
  }

  const e = estado.especial;
  const yoValido = yo && e.participantes.some((p) => p.id === yo) ? yo : null;

  const sumar = (propio: boolean) => async (nombre: string, aLosAnteriores?: boolean) => {
    const r = await cambiar({ op: "sumarme", nombre, ...(aLosAnteriores === undefined ? {} : { a_los_anteriores: aLosAnteriores }) });
    if ("falla" in r) return r.falla;
    const nuevo = r.especial.participantes.find((p) => p.nombre.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es"));
    if (propio && nuevo) elegirYo(nuevo.id);
    else {
      cerrar();
      setAviso({ texto: `${nombre} ya está en ${e.nombre}` });
    }
    return null;
  };

  if (!yoValido || cambiandoYo) {
    return <QuienSos especial={e} onElegir={elegirYo} onSumarme={sumar(true)} onVolver={cambiandoYo ? () => setCambiandoYo(false) : undefined} />;
  }

  const vista = viajeEnPantalla(e, yoValido);
  const nombre = new Map(e.participantes.map((p) => [p.id, p.nombre]));
  const orden = new Map(e.participantes.map((p, i) => [p.id, i]));
  const editando = hoja?.startsWith("gasto:") ? e.gastos.find((g) => `gasto:${g.id}` === hoja) : undefined;
  const link = linkDelEspecial(id, clave);
  // Todavia sin nadie o sin gastos: se invita a mandar el link, con su aviso.
  const invitando = vista.solo || e.gastos.length === 0;

  const mandarLink = async () => {
    const r = await compartir({ titulo: e.nombre, texto: `Anotemos los gastos de «${e.nombre}» acá:`, url: link });
    if (r === "copiado") setAviso({ texto: "Copiamos el link. Pegalo en el grupo." });
    if (r === "fallo") setAviso({ texto: "No pudimos compartir. Copiá la dirección de esta página." });
  };
  const mandarCuentas = async () => {
    const r = await compartir({ titulo: e.nombre, texto: textoDeLasCuentas(e), url: link }, navigator, { copiarTexto: true });
    if (r === "copiado") setAviso({ texto: "Copiamos las cuentas. Pegalas en el grupo." });
    if (r === "fallo") setAviso({ texto: "No pudimos compartir las cuentas desde este teléfono." });
  };

  const saldar = async (p: (typeof vista.pagos)[number]) => {
    const idPago = nuevoIdEspecial();
    if (!(await cambiarYAvisar({ op: "saldar", pago: { id: idPago, de: p.de, a: p.a, monto: p.monto, fecha: hoyEnArgentina() } }))) return;
    setAviso({ texto: p.aviso, deshacer: () => void cambiarYAvisar({ op: "borrar_pago", id: idPago }) });
    // Arriba se ve como se movieron las columnas.
    const reducido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    titulo.current?.scrollIntoView?.({ block: "end", behavior: reducido ? "auto" : "smooth" });
    titulo.current?.focus({ preventScroll: true });
  };

  return (
    <div className="mx-auto max-w-xl pb-6">
      <section className="cielo pb-5 sm:rounded-[26px]">
        <Arriba>
          <button type="button" onClick={() => abrir("opciones")} aria-label="Opciones" className="grid size-11 place-items-center">
            <Icono de={MoreHorizontal} />
          </button>
        </Arriba>
        <h1 ref={titulo} tabIndex={-1} className="px-5 pt-1 text-[19px] font-extrabold tracking-[-0.025em]">
          {e.nombre}
          {e.cerrado && <span className="font-semibold"> · Terminado</span>}
        </h1>
        <div className="px-5 pt-2.5">
          {vista.respuesta.monto == null ? (
            <p className="text-balance text-[38px] font-extrabold leading-[1.03] tracking-[-0.045em]">{vista.respuesta.frase}</p>
          ) : (
            <p className="text-[27px] font-extrabold leading-tight tracking-[-0.035em]">
              {vista.respuesta.frase} <span className="cifra -ml-1 mt-2 block text-[88px] [@media(min-height:761px)]:text-[100px]">{formatearPesos(vista.respuesta.monto)}</span>
            </p>
          )}
        </div>
        {vista.columnas && <Columnas datos={vista.columnas} />}
      </section>

      {problema && (
        <p role="alert" className="mx-5 mt-4 rounded-2xl bg-alerta-tenue p-3 text-sm">
          {problema}
        </p>
      )}

      <div className="grid gap-2 px-5 pt-4">
        {!e.cerrado && (
          <button type="button" onClick={() => abrir("anotar")} className={BOTON_MARCA}>
            <Icono de={Plus} />
            Anotar un gasto
          </button>
        )}
        {invitando && (
          <>
            <button type="button" onClick={() => void mandarLink()} className={BOTON_CLARO}>
              <Icono de={Share} />
              Mandar el link al grupo
            </button>
            <p className="pt-2 text-sm text-tinta-media">Cada uno entra con el link y elige quién es, sin crear una cuenta. Quien tenga el link puede ver y anotar gastos.</p>
          </>
        )}
      </div>

      {vista.pagos.length > 0 && (
        <section aria-labelledby="titulo-a-mano" className="px-5 pt-7">
          <h2 id="titulo-a-mano" className="text-[22px] font-extrabold tracking-[-0.03em]">
            Para quedar a mano
          </h2>
          <ul>
            {vista.pagos.map((p) => (
              <li key={`${p.de}-${p.a}`} className="flex min-h-[72px] items-center gap-3 border-t border-linea py-2 font-bold leading-tight first:border-0">
                <Inicial nombre={nombre.get(p.de) ?? "?"} tono={tonoDe(orden.get(p.de) ?? 0)} />
                <span className="min-w-0 flex-1">
                  {p.texto}
                  <b className="cifra block pt-1.5 text-[34px]">{formatearPesos(p.monto)}</b>
                </span>
                <button type="button" disabled={ocupado} onClick={() => void saldar(p)} aria-label={p.lectura} className={`min-h-12 shrink-0 rounded-[14px] px-4 font-extrabold disabled:opacity-50 ${p.mio ? "fondo-marca text-white" : "bg-papel-hundido"}`}>
                  {p.boton}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void mandarCuentas()} className={`${BOTON_CLARO} mt-3.5`}>
            <Icono de={Share} />
            Mandar las cuentas al grupo
          </button>
        </section>
      )}

      {e.gastos.length > 0 && (
        <section aria-labelledby="titulo-gastos-especial" className="px-5 pt-7">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 id="titulo-gastos-especial" className="text-[22px] font-extrabold tracking-[-0.03em]">
              Los gastos
            </h2>
            <b className="cifra pt-1 text-[30px]">
              <span className="sr-only">Total </span>
              {formatearPesos(vista.total)}
            </b>
          </div>
          <ul>
            {e.gastos.map((g) => {
              const fila = (
                <>
                  <Inicial nombre={nombre.get(g.pago_de) ?? "?"} tono={tonoDe(orden.get(g.pago_de) ?? 0)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{g.descripcion}</span>
                    <small className="block text-sm font-medium text-tinta-media">
                      {g.pago_de === yoValido ? "Pagaste vos" : `Pagó ${nombre.get(g.pago_de) ?? "?"}`}
                      {g.entre.length < e.participantes.length && `, entre ${g.entre.length}`}
                      {` · ${fechaEnPalabras(g.fecha)}`}
                    </small>
                  </span>
                  <b className="cifra pt-1 text-[30px]">{formatearPesos(g.monto)}</b>
                </>
              );
              const clase = "flex min-h-[66px] w-full items-center gap-3 py-2 text-left font-bold leading-tight";
              return (
                <li key={g.id} className="border-t border-linea first:border-0">
                  {e.cerrado ? (
                    <div className={clase}>{fila}</div>
                  ) : (
                    <button type="button" onClick={() => abrir(`gasto:${g.id}`)} className={clase}>
                      {fila}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <details className="border-t border-linea">
            <summary className="flex min-h-12 cursor-pointer items-center font-extrabold">Cuánto puso cada uno</summary>
            <ul className="grid gap-2 pb-2">
              {vista.saldo.miembros.map((m) => (
                <li key={m.uid} className="flex flex-wrap justify-between gap-x-3">
                  <span className="font-bold">{m.nombre}</span>
                  <span className="numero text-tinta-media">
                    puso {formatearPesos(m.puso)} · le tocaba {formatearPesos(m.leTocaba)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      {e.pagos.length > 0 && (
        <section aria-labelledby="titulo-pagos" className="px-5 pt-5">
          <h2 id="titulo-pagos" className="font-extrabold">
            Pagos hechos
          </h2>
          <ul>
            {e.pagos.map((p) => (
              <li key={p.id} className="flex min-h-12 items-center justify-between gap-2 text-sm text-tinta-media">
                <span>
                  {nombre.get(p.de)} le pagó <span className="numero">{formatearPesos(p.monto)}</span> a {nombre.get(p.a)}
                </span>
                <button type="button" disabled={ocupado} onClick={() => void cambiarYAvisar({ op: "borrar_pago", id: p.id })} className="min-h-11 shrink-0 px-2 font-bold text-tinta">
                  Deshacer
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="px-5 pt-4 text-sm text-tinta-media">No suma a tus gastos del mes. {!invitando && "Quien tenga el link puede ver y anotar. "}Se borra a los 180 días sin uso.</p>

      {!e.cerrado && (hoja === "anotar" || editando) && (
        <HojaDelGasto
          key={hoja}
          especial={e}
          yo={yoValido}
          gasto={editando}
          onCerrar={cerrar}
          onGuardar={async (gasto) => {
            const r = await cambiar({ op: editando ? "editar" : "anotar", gasto });
            if ("falla" in r) return r.falla;
            cerrar();
            setAviso({ texto: editando ? "Guardado" : "Anotado para todos" });
            return null;
          }}
          onBorrar={async (idGasto) => {
            const r = await cambiar({ op: "borrar", id: idGasto });
            if ("falla" in r) return r.falla;
            cerrar();
            setAviso({ texto: "Lo borraste para todos" });
            return null;
          }}
        />
      )}

      {hoja === "opciones" && (
        <Opciones
          onCerrar={cerrar}
          especial={e}
          yo={nombre.get(yoValido)!}
          ocupado={ocupado}
          onMandar={() => {
            cerrar();
            void mandarLink();
          }}
          onSumar={sumar(false)}
          onCambiarYo={() => {
            cerrar();
            setCambiandoYo(true);
          }}
          onActualizar={() => {
            cerrar();
            void cargar();
          }}
          onTerminar={async () => {
            cerrar();
            await cambiarYAvisar({ op: e.cerrado ? "reabrir" : "cerrar" });
          }}
        />
      )}

      {aviso && (
        <div role="status" className="fixed inset-x-5 bottom-[calc(96px+env(safe-area-inset-bottom))] z-[1400] flex min-h-[52px] items-center gap-3 rounded-[14px] bg-[#14122b] py-1 pl-4 pr-1.5 text-[15px] font-bold text-white shadow-flotante sm:left-auto sm:right-6 sm:bottom-6 sm:w-96">
          <span className="flex-1">{aviso.texto}</span>
          {aviso.deshacer && (
            <button
              type="button"
              onClick={() => {
                aviso.deshacer?.();
                setAviso(null);
              }}
              className="min-h-11 px-3 font-extrabold text-[#ffc83d]"
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Opciones({
  especial,
  yo,
  ocupado,
  onMandar,
  onSumar,
  onCambiarYo,
  onActualizar,
  onTerminar,
  onCerrar,
}: {
  especial: Especial;
  yo: string;
  ocupado: boolean;
  onMandar: () => void;
  onSumar: (nombre: string, aLosAnteriores?: boolean) => Promise<string | null>;
  onCambiarYo: () => void;
  onActualizar: () => void;
  onTerminar: () => void;
  onCerrar: () => void;
}) {
  const [sumando, setSumando] = useState(false);
  if (sumando) return <SumarPersona especial={especial} propio={false} onSumar={onSumar} onCerrar={onCerrar} />;
  return (
    <Hoja titulo={especial.nombre} onCerrar={onCerrar}>
      <div className="grid gap-2">
        <button type="button" onClick={onMandar} className={BOTON_CLARO}>
          <Icono de={Share} />
          Mandar el link
        </button>
        {especial.participantes.length < 30 && (
          <button type="button" onClick={() => setSumando(true)} className={BOTON_CLARO}>
            Sumar a alguien
          </button>
        )}
        <button type="button" onClick={onCambiarYo} className={BOTON_CLARO}>
          No soy {yo}
        </button>
        <button type="button" onClick={onActualizar} className={BOTON_CLARO}>
          Actualizar
        </button>
        <button type="button" disabled={ocupado} onClick={onTerminar} className={BOTON_CLARO}>
          {especial.cerrado ? "Reabrir" : "Terminar"}
        </button>
        {!especial.cerrado && <p className="pt-1 text-sm text-tinta-media">Terminado, se sigue viendo pero no se anota más. Se puede reabrir.</p>}
      </div>
    </Hoja>
  );
}
