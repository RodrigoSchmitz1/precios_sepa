import { useEffect, useRef, useState } from "react";
import { useQuienPago } from "../../contexto/useQuienPago";
import type { DescuentoGasto, Gasto, LineaGasto, TicketLeido } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { buscarDuplicado, diferenciaConTotal, gastoDeTicket, hoyEnArgentina } from "../../utils/gastos";
import { corregirLinea, correrNombres, leerCantidad, lineaNueva, pasarADescuento, sinNombre } from "../../utils/revisionDeTicket";
import QuienPago from "../hogar/QuienPago";
import CampoMonto from "./CampoMonto";
import ConQuePagaste from "./ConQuePagaste";
import FotosDelTicket from "./FotosDelTicket";
import { leerMonto, montoParaEscribir } from "./monto";

/*
  La revision antes de guardar (openspec confirmar-lectura-del-ticket): el texto
  leido en el orden del papel, confirmar en un toque y corregir solo lo que esta
  mal. El caso que importa es un nombre corrido con la suma cerrando: solo lo ve
  la persona.
*/
type Abierto =
  | { que: "linea"; i: number; original: LineaGasto; nombre: string; cantidad: string; importe: string }
  | { que: "descuento"; i: number; nombre: string; importe: string };

type Leido = { lineas: LineaGasto[]; descuentos: DescuentoGasto[] };

const fechaCorta = (fecha: string) => fecha.split("-").reverse().join("/");
const BOTON_CHICO = "rounded-xl min-h-11 px-3 text-sm font-semibold bg-marca-tenue text-marca";

export default function RevisarTicket({
  ticket,
  fotos = [],
  gastos,
  onGuardar,
  onOtraFoto,
  onCancelar,
}: {
  ticket: TicketLeido;
  /** Las fotos recien leidas, en base64: solo para mirarlas aca. */
  fotos?: string[];
  gastos: Gasto[];
  onGuardar: (gasto: Gasto, entidad?: string) => void;
  onOtraFoto: () => void;
  onCancelar: () => void;
}) {
  const [cadena, setCadena] = useState(ticket.cadena ?? "");
  const [fecha, setFecha] = useState(ticket.fecha ?? hoyEnArgentina());
  const [totalTexto, setTotalTexto] = useState(ticket.total != null ? montoParaEscribir(ticket.total) : "");
  const [leido, setLeido] = useState<Leido>({ lineas: ticket.lineas, descuentos: ticket.descuentos });
  const [anterior, setAnterior] = useState<Leido | null>(null);
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const [cabecera, setCabecera] = useState(!ticket.cadena || ticket.total == null);
  const [viendoFotos, setViendoFotos] = useState(false);
  const [confirmarDuplicado, setConfirmarDuplicado] = useState(false);
  const [entidad, setEntidad] = useState("");
  const quien = useQuienPago();
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    caja.current?.scrollIntoView?.({ block: "start" });
  }, []);

  const { lineas, descuentos } = leido;
  const total = leerMonto(totalTexto);
  const diferencia = total != null ? diferenciaConTotal(lineas, descuentos, total) : 0;
  const vacios = sinNombre(lineas);
  const cabeceraCompleta = cadena.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && total != null && total > 0;
  const completo = cabeceraCompleta && vacios === 0 && !quien.problema;
  const duplicado = completo ? buscarDuplicado(gastos, { cadena, comprobante: ticket.comprobante, fecha, total: total! }) : null;
  const falta = !cabeceraCompleta
    ? "Completá súper, fecha y total."
    : vacios > 0
      ? `Falta el nombre de ${vacios === 1 ? "1 renglón" : `${vacios} renglones`}.`
      : quien.problema;

  const guardar = () => {
    if (!completo) return;
    if (duplicado && !confirmarDuplicado) {
      setConfirmarDuplicado(true);
      return;
    }
    const gasto = gastoDeTicket({ ...ticket, descuentos }, { cadena: cadena.trim(), fecha, total: total!, lineas });
    onGuardar({ ...gasto, ...quien.valor }, entidad || undefined);
  };

  /** Mueve o saca renglones: se puede deshacer, y cierra lo que estaba abierto. */
  const reacomodar = (nuevo: Leido) => {
    setAnterior(leido);
    setLeido(nuevo);
    setAbierto(null);
  };
  const deshacer = () => {
    if (anterior) setLeido(anterior);
    setAnterior(null);
    setAbierto(null);
  };

  const abrirLinea = (i: number, l: LineaGasto) =>
    setAbierto({ que: "linea", i, original: l, nombre: l.descripcion, cantidad: String(l.cantidad).replace(".", ","), importe: l.importe ? montoParaEscribir(l.importe) : "" });

  // Se aplica mientras se escribe, contra lo que habia al abrir: volver atras recupera el producto.
  const editarLinea = (cambios: { nombre?: string; cantidad?: string; importe?: string }) => {
    if (abierto?.que !== "linea") return;
    const nuevo = { ...abierto, ...cambios };
    const corregida = corregirLinea(nuevo.original, {
      descripcion: nuevo.nombre,
      cantidad: leerCantidad(nuevo.cantidad, nuevo.original.cantidad),
      importe: leerMonto(nuevo.importe) ?? 0,
    });
    setAbierto(nuevo);
    setAnterior(null);
    setLeido({ descuentos, lineas: lineas.map((l, j) => (j === nuevo.i ? corregida : l)) });
  };

  const editarDescuento = (cambios: { nombre?: string; importe?: string }) => {
    if (abierto?.que !== "descuento") return;
    const nuevo = { ...abierto, ...cambios };
    const corregido = { descripcion: nuevo.nombre, importe: leerMonto(nuevo.importe) ?? 0 };
    setAbierto(nuevo);
    setAnterior(null);
    setLeido({ lineas, descuentos: descuentos.map((d, j) => (j === nuevo.i ? corregido : d)) });
  };

  const agregar = () => {
    const nueva = lineaNueva();
    setAnterior(null);
    setLeido({ descuentos, lineas: [...lineas, nueva] });
    abrirLinea(lineas.length, nueva);
  };

  return (
    <div ref={caja} className="scroll-mt-20">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-lg font-bold text-tinta">Revisá el ticket</h2>
        {fotos.length > 0 && (
          <button type="button" onClick={() => setViendoFotos(true)} className={BOTON_CHICO}>
            Ver {fotos.length === 1 ? "la foto" : "las fotos"}
          </button>
        )}
      </div>

      {cabecera ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-sm text-tinta-media">
            Súper
            <input value={cadena} onChange={(e) => setCadena(e.target.value)} className="campo" />
          </label>
          <label className="grid gap-1 text-sm text-tinta-media">
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo" />
          </label>
          <label className="grid gap-1 text-sm text-tinta-media">
            Total
            <CampoMonto valor={totalTexto} onCambiar={setTotalTexto} className="campo numero" />
          </label>
        </div>
      ) : (
        <button type="button" onClick={() => setCabecera(true)} className="w-full flex items-center gap-3 rounded-2xl border border-linea px-3 py-2 text-left min-h-12">
          <span className="flex-1 min-w-0">
            <span className="block text-base font-bold text-tinta break-words">{cadena}</span>
            <span className="block text-sm text-tinta-media">{fechaCorta(fecha)}</span>
          </span>
          <span className="text-lg font-extrabold text-tinta numero">{total != null ? formatearPesos(total) : ""}</span>
          <span className="text-sm font-semibold text-marca">Cambiar</span>
        </button>
      )}
      {!ticket.fecha && (
        <p role="status" className="mt-2 rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
          No pudimos leer la fecha: pusimos la de hoy.
        </p>
      )}
      {total != null && Math.abs(diferencia) >= 1 && (
        <p role="status" className="mt-2 rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
          {diferencia > 0
            ? `Faltan ${formatearPesos(diferencia)} de líneas para llegar al total. Podés guardarlo igual o sacar otra foto.`
            : `Las líneas suman ${formatearPesos(-diferencia)} más que el total. Revisá si alguna se leyó dos veces.`}
        </p>
      )}

      <p className="mt-3 text-xs text-tinta-suave">Mirá que cada nombre tenga su precio. Para corregir, tocá el renglón.</p>
      <ul className="mt-1 divide-y divide-linea">
        {lineas.map((l, i) => {
          const editando = abierto?.que === "linea" && abierto.i === i ? abierto : null;
          return (
            <li key={i} data-renglon>
              <button
                type="button"
                aria-expanded={!!editando}
                onClick={() => (editando ? setAbierto(null) : abrirLinea(i, l))}
                className="w-full flex items-start gap-3 py-2 text-left min-h-11"
              >
                <span className="flex-1 min-w-0">
                  <span className={`block text-sm break-words ${l.descripcion.trim() ? "text-tinta" : "font-semibold text-alerta"}`}>
                    {l.descripcion.trim() || "Falta el nombre"}
                  </span>
                  {l.nombre && l.nombre !== l.descripcion && <span className="block text-xs text-tinta-suave break-words">{l.nombre}</span>}
                  {l.cantidad !== 1 && (
                    <span className="block text-xs text-tinta-suave">
                      {String(l.cantidad).replace(".", ",")} × {formatearPesos(l.precio_unitario)}
                    </span>
                  )}
                </span>
                <span className="text-sm text-tinta numero shrink-0">{formatearPesos(l.importe)}</span>
              </button>
              {editando && (
                <div className="pb-3 grid gap-2">
                  <label className="grid gap-1 text-sm text-tinta-media">
                    Nombre
                    <input value={editando.nombre} onChange={(e) => editarLinea({ nombre: e.target.value })} maxLength={80} className="campo" />
                  </label>
                  <div className="grid grid-cols-[1fr_2fr] gap-2">
                    <label className="grid gap-1 text-sm text-tinta-media">
                      Cantidad
                      <input inputMode="decimal" value={editando.cantidad} onChange={(e) => editarLinea({ cantidad: e.target.value })} className="campo numero" />
                    </label>
                    <label className="grid gap-1 text-sm text-tinta-media">
                      Importe
                      <CampoMonto valor={editando.importe} onCambiar={(v) => editarLinea({ importe: v })} className="campo numero" />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setAbierto(null)} className={BOTON_CHICO}>
                      Listo
                    </button>
                    <button type="button" onClick={() => reacomodar({ descuentos, lineas: lineas.filter((_, j) => j !== i) })} className={BOTON_CHICO}>
                      Sacar
                    </button>
                    <button type="button" onClick={() => reacomodar(pasarADescuento(lineas, descuentos, i))} className={BOTON_CHICO}>
                      Es un descuento
                    </button>
                  </div>
                  <p className="text-xs text-tinta-suave">¿Los nombres quedaron corridos de acá para abajo?</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => reacomodar({ descuentos, lineas: correrNombres(lineas, i, "arriba") })} className={BOTON_CHICO}>
                      ↑ Subir los nombres
                    </button>
                    <button type="button" onClick={() => reacomodar({ descuentos, lineas: correrNombres(lineas, i, "abajo") })} className={BOTON_CHICO}>
                      ↓ Bajar los nombres
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {descuentos.map((d, i) => {
          const editando = abierto?.que === "descuento" && abierto.i === i ? abierto : null;
          return (
            <li key={`d${i}`} data-descuento className="text-ahorro">
              <button
                type="button"
                aria-expanded={!!editando}
                onClick={() => setAbierto(editando ? null : { que: "descuento", i, nombre: d.descripcion, importe: montoParaEscribir(d.importe) })}
                className="w-full flex items-start gap-3 py-2 text-left min-h-11"
              >
                <span className="flex-1 min-w-0 text-sm break-words">{d.descripcion}</span>
                <span className="text-sm numero shrink-0">−{formatearPesos(d.importe)}</span>
              </button>
              {editando && (
                <div className="pb-3 grid gap-2">
                  <label className="grid gap-1 text-sm text-tinta-media">
                    Descuento
                    <input value={editando.nombre} onChange={(e) => editarDescuento({ nombre: e.target.value })} maxLength={80} className="campo" />
                  </label>
                  <label className="grid gap-1 text-sm text-tinta-media">
                    Importe
                    <CampoMonto valor={editando.importe} onCambiar={(v) => editarDescuento({ importe: v })} className="campo numero" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setAbierto(null)} className={BOTON_CHICO}>
                      Listo
                    </button>
                    <button type="button" onClick={() => reacomodar({ lineas, descuentos: descuentos.filter((_, j) => j !== i) })} className={BOTON_CHICO}>
                      Sacar
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={agregar} className="text-marca text-sm font-semibold min-h-11">
        + Agregar un renglón
      </button>

      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        <ConQuePagaste valor={entidad} onCambiar={setEntidad} />
        {quien.valor && <QuienPago miembros={quien.miembros} valor={quien.valor} onCambiar={quien.setValor} problema={quien.problema} />}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onOtraFoto} className="bg-marca-tenue text-marca font-bold rounded-2xl min-h-12 px-5">
          Sacar otra foto
        </button>
        <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
          Cancelar
        </button>
      </div>

      {/* Siempre a la vista: en el celular, justo arriba de la barra de abajo. */}
      <div data-barra-guardar className="sticky z-10 bottom-[calc(80px+env(safe-area-inset-bottom))] sm:bottom-3 mt-3 rounded-2xl bg-papel border border-linea shadow-flotante p-2 grid gap-2">
        {anterior && (
          <div className="flex items-center justify-between gap-3">
            <p role="status" className="text-sm text-tinta">Listo el cambio.</p>
            <button type="button" onClick={deshacer} className={BOTON_CHICO}>
              Deshacer
            </button>
          </div>
        )}
        {falta && (
          <p role="status" className="text-sm font-semibold text-alerta">
            {falta}
          </p>
        )}
        {duplicado && confirmarDuplicado && (
          <p role="alert" className="rounded-xl bg-alerta-tenue text-tinta text-sm p-2">
            Este ticket ya está cargado (del {fechaCorta(duplicado.fecha)}). Tocá “Guardar igual” solo si es otra compra.
          </p>
        )}
        <button type="button" disabled={!completo} onClick={guardar} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          {duplicado && confirmarDuplicado ? "Guardar igual" : "Está bien, guardar"}
        </button>
      </div>

      {viendoFotos && <FotosDelTicket fotos={fotos} onCerrar={() => setViendoFotos(false)} />}
    </div>
  );
}
