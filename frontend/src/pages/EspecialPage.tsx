import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import Titular from "../components/Titular";
import FormGastoEspecial, { type DatosGastoEspecial } from "../components/especial/FormGastoEspecial";
import { fechaEnPalabras, formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import {
  cambiarEspecial,
  FallaEspecial,
  leerEspecial,
  leerMisEspeciales,
  linkDelEspecial,
  nuevoIdEspecial,
  recordarEspecial,
  saldoDelEspecial,
  type Especial,
  type GastoEspecial,
  type Operacion,
} from "../utils/especial";

/*
  Un gasto especial abierto con su link (openspec gasto-especial). La clave
  viene en el # y no se manda al pedir la pagina. Sin cuenta: la primera vez
  se pregunta quien es la persona y el telefono lo recuerda.

  Se actualiza al abrir, al volver a la pantalla y con "Actualizar". Un cambio
  que falla deja el formulario como estaba, con el motivo de la API.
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

function Compartir({ link, nombre, destacado }: { link: string; nombre: string; destacado: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const texto = `Anotemos los gastos de «${nombre}» acá: ${link}`;
  return (
    <section aria-label="Compartir" className={`rounded-2xl p-4 mb-5 ${destacado ? "bg-marca-tenue border border-marca/30" : "bg-papel-hundido"}`}>
      {destacado && <p className="font-bold text-tinta mb-1">¡Listo! Compartilo con los demás</p>}
      <p className="text-sm text-tinta-media">Quien tenga el link puede ver y anotar gastos. Compartilo solo con quienes participan.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
          target="_blank"
          rel="noreferrer"
          className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4 inline-flex items-center"
        >
          Compartir por WhatsApp
        </a>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(
              () => setCopiado(true),
              () => setCopiado(false),
            );
          }}
          className="rounded-2xl min-h-11 px-4 font-bold bg-papel text-tinta border border-linea-fuerte"
        >
          {copiado ? "¡Copiado!" : "Copiar link"}
        </button>
      </div>
    </section>
  );
}

function QuienSos({ especial, onElegir, onSumarme, ocupado }: { especial: Especial; onElegir: (id: string) => void; onSumarme: (nombre: string) => void; ocupado: boolean }) {
  const [otro, setOtro] = useState(false);
  const [nombre, setNombre] = useState("");
  return (
    <section aria-labelledby="titulo-quien" className="tarjeta p-5 mb-5">
      <h2 id="titulo-quien" className="text-lg font-bold text-tinta mb-2">
        ¿Quién sos?
      </h2>
      <div className="flex flex-wrap gap-2">
        {especial.participantes.map((p) => (
          <button key={p.id} type="button" onClick={() => onElegir(p.id)} className="rounded-full min-h-11 px-4 font-semibold bg-papel text-tinta border border-linea-fuerte hover:border-marca">
            {p.nombre}
          </button>
        ))}
        {!otro && (
          <button type="button" onClick={() => setOtro(true)} className="rounded-full min-h-11 px-4 font-semibold text-marca">
            Soy otra persona
          </button>
        )}
      </div>
      {otro && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (nombre.trim()) onSumarme(nombre.trim());
          }}
        >
          <input value={nombre} maxLength={30} onChange={(e) => setNombre(e.target.value)} className="campo min-w-0 flex-1" placeholder="Tu nombre" aria-label="Tu nombre" />
          <button type="submit" disabled={!nombre.trim() || ocupado} className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50">
            Sumarme
          </button>
        </form>
      )}
    </section>
  );
}

function FilaGasto({
  gasto,
  especial,
  editable,
  yo,
  ocupado,
  onEditar,
  onBorrar,
}: {
  gasto: GastoEspecial;
  especial: Especial;
  editable: boolean;
  yo: string | null;
  ocupado: boolean;
  onEditar: (d: DatosGastoEspecial) => Promise<unknown>;
  onBorrar: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const nombre = new Map(especial.participantes.map((p) => [p.id, p.nombre]));
  const todos = gasto.entre.length === especial.participantes.length;
  return (
    <li className="tarjeta">
      <details>
        <summary className="cursor-pointer list-none px-4 py-3 min-h-11 flex justify-between gap-3">
          <span className="min-w-0">
            <span className="block font-semibold text-tinta truncate">{gasto.descripcion}</span>
            <span className="block text-xs text-tinta-media">
              Pagó {nombre.get(gasto.pago_de) ?? "?"} · {todos ? "entre todos" : `entre ${gasto.entre.map((id) => nombre.get(id) ?? "?").join(", ")}`} · {fechaEnPalabras(gasto.fecha)}
            </span>
          </span>
          <span className="numero shrink-0 font-bold text-tinta">{formatearPesos(gasto.monto)}</span>
        </summary>
        {editable && (
          <div className="px-4 pb-4">
            {editando ? (
              <FormGastoEspecial
                participantes={especial.participantes}
                yo={yo}
                gasto={gasto}
                ocupado={ocupado}
                onGuardar={(d) => void onEditar(d).then((ok) => ok && setEditando(false))}
                onCancelar={() => setEditando(false)}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button type="button" onClick={() => setEditando(true)} className="font-semibold text-marca min-h-11 px-1">
                  Editar
                </button>
                {confirmar ? (
                  <>
                    <span className="text-tinta">¿Borrar este gasto? Se borra para todos.</span>
                    <button type="button" onClick={onBorrar} className="text-alerta font-bold min-h-11 px-3">
                      Sí, borrar
                    </button>
                    <button type="button" onClick={() => setConfirmar(false)} className="text-tinta-media font-semibold min-h-11 px-3">
                      No
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirmar(true)} className="text-tinta-media font-semibold min-h-11 px-1">
                    Borrar
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </details>
    </li>
  );
}

export default function EspecialPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const clave = leerClave(location.hash);
  const recienCreado = (location.state as { recienCreado?: boolean } | null)?.recienCreado === true;
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [yo, setYo] = useState<string | null>(() => leerMisEspeciales().find((e) => e.id === id)?.yo ?? null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [anotando, setAnotando] = useState(false);
  const [cambiandoYo, setCambiandoYo] = useState(false);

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
      setAviso(null);
    } catch (e) {
      const mensaje = e instanceof FallaEspecial ? e.message : "No se pudo abrir. Probá de nuevo en un rato.";
      setEstado((actual) => (actual.tipo === "listo" && e instanceof FallaEspecial && e.estado === 0 ? actual : { tipo: "error", mensaje }));
      if (e instanceof FallaEspecial && e.estado === 0) setAviso(mensaje);
    }
  }, [id, clave, recibir]);

  useEffect(() => {
    void Promise.resolve().then(cargar);
    const alVolver = () => document.visibilityState === "visible" && void cargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, [cargar]);

  /** Manda una operacion; devuelve el gasto especial actualizado, o null si fallo. */
  const cambiar = async (op: Operacion): Promise<Especial | null> => {
    setOcupado(true);
    try {
      const e = await cambiarEspecial(id, clave, op);
      recibir(e);
      setAviso(null);
      return e;
    } catch (err) {
      setAviso(err instanceof FallaEspecial ? err.message : "No se pudo guardar. Probá de nuevo en un rato.");
      return null;
    } finally {
      setOcupado(false);
    }
  };

  const elegirYo = (quien: string | null) => {
    setYo(quien);
    setCambiandoYo(false);
    if (estado.tipo === "listo") recordarEspecial({ id, clave, nombre: estado.especial.nombre, yo: quien });
  };

  if (estado.tipo === "cargando") return <p className="py-16 text-center text-tinta-media">Abriendo…</p>;
  if (estado.tipo === "error") {
    return (
      <div className="max-w-3xl mx-auto">
        <Titular antetitulo="Gasto especial" compacto>
          No pudimos abrirlo
        </Titular>
        <p role="alert" className="text-base text-tinta mb-4">
          {estado.mensaje}
        </p>
        <Link to="/gastos" className="font-bold text-marca underline">
          Ir a Mis gastos
        </Link>
      </div>
    );
  }

  const e = estado.especial;
  const yoValido = yo && e.participantes.some((p) => p.id === yo) ? yo : null;
  const saldo = saldoDelEspecial(e);
  const nombre = new Map(e.participantes.map((p) => [p.id, p.nombre]));
  const total = e.gastos.reduce((s, g) => s + g.monto, 0);
  const editable = !e.cerrado;

  return (
    <div className="max-w-3xl mx-auto">
      <Titular antetitulo={e.cerrado ? "Gasto especial · cerrado" : "Gasto especial"} compacto>
        {e.nombre}
      </Titular>

      {aviso && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4 flex justify-between gap-2">
          {aviso}
          <button type="button" onClick={() => setAviso(null)} aria-label="Cerrar el aviso" className="font-bold px-1">
            ✕
          </button>
        </p>
      )}

      <Compartir link={linkDelEspecial(id, clave)} nombre={e.nombre} destacado={recienCreado && e.gastos.length === 0} />

      {(!yoValido || cambiandoYo) && (
        <QuienSos
          especial={e}
          ocupado={ocupado}
          onElegir={elegirYo}
          onSumarme={(n) =>
            void cambiar({ op: "sumarme", nombre: n }).then((actual) => {
              const nuevo = actual?.participantes.find((p) => p.nombre.toLocaleLowerCase("es") === n.replace(/\s+/g, " ").toLocaleLowerCase("es"));
              if (nuevo) elegirYo(nuevo.id);
            })
          }
        />
      )}

      <section aria-labelledby="titulo-saldo" className="tarjeta p-5 mb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="titulo-saldo" className="text-lg font-bold text-tinta">
            Cómo quedan
          </h2>
          <span className="text-sm text-tinta-media">
            Total <span className="numero font-bold text-tinta">{formatearPesos(total)}</span>
          </span>
        </div>
        {saldo.aMano ? (
          <p className="mt-2 font-semibold text-ahorro">{e.gastos.length ? "Están a mano." : "Todavía no hay gastos."}</p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {saldo.pagos.map((p) => (
              <li key={`${p.de}-${p.a}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-papel-hundido px-3 py-2">
                <span className="text-tinta">
                  <strong>{nombre.get(p.de)}</strong> le paga <span className="numero font-bold">{formatearPesos(p.monto)}</span> a <strong>{nombre.get(p.a)}</strong>
                </span>
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => void cambiar({ op: "saldar", pago: { id: nuevoIdEspecial(), de: p.de, a: p.a, monto: p.monto, fecha: hoyEnArgentina() } })}
                  className="font-bold text-marca min-h-11 px-2 disabled:opacity-50"
                >
                  Saldado
                </button>
              </li>
            ))}
          </ul>
        )}
        {e.gastos.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer min-h-11 flex items-center font-semibold text-tinta-media">Cuánto puso cada uno</summary>
            <ul className="grid gap-1">
              {saldo.miembros.map((m) => (
                <li key={m.uid} className="flex justify-between gap-3">
                  <span className="text-tinta">{m.nombre}</span>
                  <span className="numero text-tinta-media">
                    puso {formatearPesos(m.puso)} · le tocaba {formatearPesos(m.leTocaba)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
        {e.pagos.length > 0 && (
          <ul className="mt-3 grid gap-1 text-sm text-tinta-media">
            {e.pagos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2">
                <span>
                  ✓ {nombre.get(p.de)} le pagó <span className="numero">{formatearPesos(p.monto)}</span> a {nombre.get(p.a)}
                </span>
                <button type="button" disabled={ocupado} onClick={() => void cambiar({ op: "borrar_pago", id: p.id })} className="text-xs font-semibold min-h-11 px-2">
                  Deshacer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editable &&
        (anotando ? (
          <section className="tarjeta p-5 mb-5">
            <h2 className="text-lg font-bold text-tinta mb-3">Anotar un gasto</h2>
            <FormGastoEspecial
              participantes={e.participantes}
              yo={yoValido}
              ocupado={ocupado}
              onGuardar={(d) => void cambiar({ op: "anotar", gasto: { id: nuevoIdEspecial(), ...d } }).then((ok) => ok && setAnotando(false))}
              onCancelar={() => setAnotando(false)}
            />
          </section>
        ) : (
          <button type="button" onClick={() => setAnotando(true)} className="w-full fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 mb-5">
            + Anotar un gasto
          </button>
        ))}

      {e.gastos.length > 0 && (
        <section aria-labelledby="titulo-gastos-especial" className="mb-5">
          <h2 id="titulo-gastos-especial" className="text-lg font-bold text-tinta mb-2">
            Gastos
          </h2>
          <ul className="grid gap-2">
            {e.gastos.map((g) => (
              <FilaGasto
                key={`${g.id}-${g.actualizado}`}
                gasto={g}
                especial={e}
                editable={editable}
                yo={yoValido}
                ocupado={ocupado}
                onEditar={(d) => cambiar({ op: "editar", gasto: { id: g.id, ...d } })}
                onBorrar={() => void cambiar({ op: "borrar", id: g.id })}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2 mb-6 text-sm">
        <button type="button" onClick={() => void cargar()} className="rounded-2xl min-h-11 px-4 font-bold bg-papel text-tinta border border-linea-fuerte">
          Actualizar
        </button>
        <button type="button" disabled={ocupado} onClick={() => void cambiar({ op: e.cerrado ? "reabrir" : "cerrar" })} className="rounded-2xl min-h-11 px-4 font-semibold text-tinta-media disabled:opacity-50">
          {e.cerrado ? "Reabrir" : "Cerrar el gasto especial"}
        </button>
        {yoValido && !cambiandoYo && (
          <button type="button" onClick={() => setCambiandoYo(true)} className="rounded-2xl min-h-11 px-4 font-semibold text-tinta-media">
            No soy {nombre.get(yoValido)}
          </button>
        )}
      </div>
      <p className="text-xs text-tinta-suave text-center mb-6">No suma a tus gastos del mes. Se borra a los 180 días sin uso.</p>
    </div>
  );
}
