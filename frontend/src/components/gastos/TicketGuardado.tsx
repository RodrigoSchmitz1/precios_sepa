import { useState } from "react";
import { cotizarLista } from "../../api/client";
import { useZona } from "../../contexto/zona";
import type { Gasto } from "../../types";
import { compararTicket, itemsDelTicket, type Comparacion } from "../../utils/comparacionTicket";
import { formatearPesos, porcentajeEntero } from "../../utils/formato";
import { ahorroDelBanco } from "../../utils/ahorroDelMes";
import { nombreCategoria } from "../../utils/nombres";
import { InicialDeCadena } from "./GraficosDelMes";
import { conProductos } from "../../utils/compraOnline";
import { esDelSuper, iconoRubroNoSuper, puedeEditarseAMano, tituloDelGasto } from "../../utils/gastos";
import AnotarMonto, { type OpcionesAlGuardar } from "./AnotarMonto";
import { textoQuienPago, type QuienPagoValor } from "../../utils/reparto";
import type { Miembro } from "../../utils/saldoHogar";
import QuienPago from "../hogar/QuienPago";
import { useQuienPago } from "../../contexto/useQuienPago";
import Esqueleto from "../paneles/Esqueleto";

/*
  Un gasto de la lista del mes, plegado. Al abrirlo se ven sus lineas y, si es
  de una foto, cuanto salian sus productos en la cadena mas barata de la zona
  (se cotiza recien al abrir: no hay un pedido por cada ticket de la lista).
*/
export default function TicketGuardado({
  gasto,
  coberturaMinima,
  onBorrar,
  comparacionDelMes = null,
  miembros = null,
  sinSubir = false,
  onCambiarReparto,
  onEditar,
  onRepetir,
  conHogar = true,
}: {
  gasto: Gasto;
  /** La regla que mando la API al leer un ticket; null: no se compara. */
  coberturaMinima: number | null;
  /** Sin onBorrar no se ofrece borrar: los tickets de ejemplo (ejemplo-para-empezar). */
  onBorrar?: () => void;
  /** La comparacion con la cadena mas barata de la zona, sacada de la cotizacion del mes (app-para-el-usuario). */
  comparacionDelMes?: Comparacion | null;
  /** Los miembros del hogar: con ellos se muestra quien pago y se puede cambiar (gastos-compartidos). */
  miembros?: Miembro[] | null;
  /** Cargado sin conexion: todavia no llego al servidor. */
  sinSubir?: boolean;
  onCambiarReparto?: (v: QuienPagoValor) => void;
  /** Guardar un gasto anotado a mano ya editado (monto, rubro o super, detalle,
   *  fecha y quien pago). Sin onEditar no se ofrece: los de ejemplo. */
  onEditar?: (g: Gasto, entidad?: string, opciones?: OpcionesAlGuardar) => void;
  /** "Repetir hoy" (carga-rapida-en-gastos): abre "Anotar un gasto" con este de base. */
  onRepetir?: () => void;
  /** false: la edicion no pregunta quien pago (gastos personales). */
  conHogar?: boolean;
}) {
  const { zona } = useZona();
  const [comparacion, setComparacion] = useState<Comparacion | "cargando" | "error" | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [editando, setEditando] = useState(false);
  const editable = !!onEditar && puedeEditarseAMano(gasto);
  const ahorro = gasto.descuentos.reduce((s, d) => s + d.importe, 0);

  const cotizar = async () => {
    if (comparacion !== null || !conProductos(gasto) || coberturaMinima == null) return;
    const datos = itemsDelTicket(gasto);
    if (datos.cobertura < coberturaMinima || datos.items.length === 0) {
      setComparacion(compararTicket(gasto, datos, null, coberturaMinima));
      return;
    }
    if (!zona) {
      setComparacion({ estado: "sin-zona" });
      return;
    }
    setComparacion("cargando");
    try {
      const cotizacion = await cotizarLista(datos.items, zona.cadenas);
      setComparacion(compararTicket(gasto, datos, cotizacion, coberturaMinima));
    } catch {
      setComparacion("error");
    }
  };

  return (
    <details className="py-2" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && cotizar()}>
      {/* Un movimiento como en una app de gastos (mis-gastos-como-app): la fecha la da el encabezado del dia. */}
      <summary className="flex items-center gap-3 min-h-12 cursor-pointer list-none">
        {esDelSuper(gasto) ? (
          <InicialDeCadena cadena={gasto.cadena} />
        ) : (
          <span aria-hidden="true" className="w-10 h-10 rounded-xl grid place-items-center bg-papel-hundido text-lg shrink-0">
            {iconoRubroNoSuper(gasto.rubro!)}
          </span>
        )}
        <span className="flex-1 min-w-0">
          <span className="block text-base font-semibold text-tinta truncate">{tituloDelGasto(gasto)}</span>
          <span className="block text-xs text-tinta-suave">
            {gasto.fijo
              ? "fijo · se anota solo cada mes"
              : !esDelSuper(gasto)
              ? `${gasto.origen === "foto" ? "foto" : "a mano"} · no es del súper`
              : gasto.origen === "mano"
              ? "a mano"
              : `${gasto.lineas.length} ${gasto.lineas.length === 1 ? "producto" : "productos"} · ${gasto.origen === "online" ? "🛒 compra online" : "ticket"}`}
            {gasto.pago && ` · 💳 ${gasto.pago.entidad}`}
          </span>
          {miembros && textoQuienPago(gasto, miembros) && <span className="block text-xs font-semibold text-tinta-media">{textoQuienPago(gasto, miembros)}</span>}
          {gasto.solo_en_telefono && <span className="block text-xs font-semibold text-tinta-suave">📱 Solo en este teléfono</span>}
          {sinSubir && !gasto.solo_en_telefono && <span className="block text-xs font-semibold text-alerta">⏳ Sin subir</span>}
        </span>
        <span className="text-right min-w-0 max-w-[55%]">
          <span className="block text-base font-bold text-tinta numero">{formatearPesos(gasto.total)}</span>
          {ahorro > 0 && <span className="block text-xs font-semibold text-ahorro numero">−{formatearPesos(ahorro)} en promos</span>}
          {ahorroDelBanco(gasto) > 0 && (
            <span className="block text-xs font-semibold text-marca numero">
              −{formatearPesos(ahorroDelBanco(gasto))} con tu banco{gasto.pago!.tipo === "reintegro" ? " (reintegro)" : ""}
            </span>
          )}
          {gasto.pago && gasto.pago.ahorro > 0 && ahorroDelBanco(gasto) === 0 && (
            <span className="block text-xs font-semibold text-tinta-suave">el reintegro no llegó</span>
          )}
          {comparacionDelMes?.estado === "ok" && !comparacionDelMes.esLaMisma && comparacionDelMes.diferencia >= 1 && (
            <span className="block text-xs font-semibold text-marca numero">
              en {comparacionDelMes.cadena}: −{formatearPesos(comparacionDelMes.diferencia)}
            </span>
          )}
        </span>
      </summary>

      <div className="pt-3">
        {conProductos(gasto) && coberturaMinima != null && <BloqueComparacion comparacion={comparacion} coberturaMinima={coberturaMinima} />}
        {gasto.lineas.length > 0 && (
          <ul className="mt-3 divide-y divide-linea">
            {gasto.lineas.map((l, i) => (
              <li key={i} className="flex items-start gap-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-tinta break-words">{l.nombre ?? l.descripcion}</p>
                  <p className="text-xs text-tinta-suave">{nombreCategoria(l.categoria)}</p>
                </div>
                <span className="text-sm numero shrink-0">{formatearPesos(l.importe)}</span>
              </li>
            ))}
          </ul>
        )}
        {ahorro > 0 && <p className="mt-2 text-sm text-ahorro font-semibold">Ahorraste {formatearPesos(ahorro)} en promos</p>}
        {/* Los anotados a mano se editan enteros (quien pago incluido); los de foto, solo quien pago. */}
        {miembros && onCambiarReparto && !editable && <EditarQuienPago gasto={gasto} onGuardar={onCambiarReparto} />}
        {editando && onEditar && (
          <AnotarMonto
            gasto={gasto}
            conHogar={conHogar}
            onGuardar={(g, entidad, opciones) => {
              onEditar(g, entidad, opciones);
              setEditando(false);
            }}
            onCancelar={() => setEditando(false)}
          />
        )}
        {!editando && (editable || (onRepetir && gasto.origen === "mano" && !gasto.fijo)) && (
          <div className="mt-3 flex flex-wrap gap-x-4">
            {editable && (
              <button type="button" onClick={() => { setEditando(true); setConfirmar(false); }} className="text-sm font-semibold text-marca min-h-11 px-1">
                Editar este gasto
              </button>
            )}
            {onRepetir && gasto.origen === "mano" && !gasto.fijo && (
              <button type="button" onClick={onRepetir} className="text-sm font-semibold text-marca min-h-11 px-1">
                Repetir hoy
              </button>
            )}
          </div>
        )}
        {onBorrar && !editando && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {confirmar ? (
              <>
                <span className="text-sm text-tinta">{miembros ? "¿Borrar este gasto? Se borra para todo el hogar." : "¿Borrar este gasto?"}</span>
                <button type="button" onClick={onBorrar} className="text-alerta font-bold min-h-11 px-3">Sí, borrar</button>
                <button type="button" onClick={() => setConfirmar(false)} className="text-tinta-media font-semibold min-h-11 px-3">No</button>
              </>
            ) : (
              <button type="button" onClick={() => setConfirmar(true)} className="text-tinta-media text-sm font-semibold min-h-11 px-1">
                Borrar este gasto
              </button>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

/** Cambiar quien pago y el reparto de un gasto ya guardado. */
function EditarQuienPago({ gasto, onGuardar }: { gasto: Gasto; onGuardar: (v: QuienPagoValor) => void }) {
  const quien = useQuienPago({ pago_de: gasto.pago_de ?? undefined, reparto: gasto.reparto ?? null });
  const [abierto, setAbierto] = useState(false);
  if (!quien.valor) return null;
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="mt-3 text-sm font-semibold text-marca min-h-11 px-1">
        Cambiar quién pagó o el reparto
      </button>
    );
  }
  return (
    <div className="mt-3 grid gap-2">
      <QuienPago miembros={quien.miembros} valor={quien.valor} onCambiar={quien.setValor} problema={quien.problema} />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!!quien.problema}
          onClick={() => {
            onGuardar(quien.valor!);
            setAbierto(false);
          }}
          className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4 disabled:opacity-50"
        >
          Guardar
        </button>
        <button type="button" onClick={() => setAbierto(false)} className="text-tinta-media font-semibold min-h-11 px-3">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function BloqueComparacion({ comparacion, coberturaMinima }: { comparacion: Comparacion | "cargando" | "error" | null; coberturaMinima: number }) {
  if (comparacion === null || comparacion === "cargando") return <Esqueleto renglones={2} />;
  if (comparacion === "error") return <p className="text-sm text-tinta-suave">No pudimos comparar este ticket ahora.</p>;
  switch (comparacion.estado) {
    case "sin-zona":
      return <p className="text-sm text-tinta-media">Elegí tu zona arriba para ver cuánto salían estos productos en los súper que tenés cerca.</p>;
    case "poca-cobertura":
      return (
        <p className="text-sm text-tinta-media">
          Reconocimos {porcentajeEntero(comparacion.cobertura)} de este ticket: no alcanza para compararlo (hace falta al menos {porcentajeEntero(coberturaMinima)}).
        </p>
      );
    case "sin-cadena-completa":
      return <p className="text-sm text-tinta-media">Ningún súper de tu zona informa precio de todos estos productos.</p>;
    case "ok":
      if (comparacion.esLaMisma) {
        return (
          <p className="rounded-2xl bg-ahorro-tenue text-tinta text-sm p-3">
            Compraste en el súper de tu zona donde estos productos salían más baratos, a precio de lista.
          </p>
        );
      }
      if (comparacion.diferencia <= 0) {
        // La mas barata que tiene todo cobra mas que lo que figura en el ticket:
        // no se puede decir que se compro "en la mas barata" (el super del
        // ticket puede no informar todos esos productos a SEPA).
        return (
          <p className="rounded-2xl bg-ahorro-tenue text-tinta text-sm p-3">
            Ningún súper de tu zona tenía estos productos más baratos: en <strong>{comparacion.cadena}</strong>, el más barato con
            todos, salían <strong className="numero">{formatearPesos(comparacion.total)}</strong> a precio de lista.
          </p>
        );
      }
      return (
        <p className="rounded-2xl bg-marca-tenue text-tinta text-sm p-3">
          Estos productos te figuran {formatearPesos(comparacion.pagado)} en el ticket. En <strong>{comparacion.cadena}</strong> salían{" "}
          <strong className="numero">{formatearPesos(comparacion.total)}</strong>, {formatearPesos(comparacion.diferencia)} menos. A precio de lista, sin promos.
        </p>
      );
  }
}
