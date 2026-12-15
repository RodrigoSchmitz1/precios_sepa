import { useId, useMemo, useState } from "react";
import type { Gasto } from "../../types";
import { editarGastoAMano, gastoAMano, gastoNoSuper, hoyEnArgentina } from "../../utils/gastos";
import { SUPER, memoriaDeGastos, recuerdoDe, textoDelGasto, ultimosParaRepetir } from "../../utils/memoriaDeGastos";
import { iconoRubroNoSuper, leerRubros, nombreRubroNoSuper } from "../../utils/rubrosNoSuper";
import { formatearPesos } from "../../utils/formato";
import { leerMonto, montoParaEscribir } from "./monto";
import CampoMonto from "./CampoMonto";
import ConQuePagaste from "./ConQuePagaste";
import QuienPago from "../hogar/QuienPago";
import { useQuienPago } from "../../contexto/useQuienPago";

/** Lo que se eligio ademas del gasto (carga-rapida-en-gastos). */
export type OpcionesAlGuardar = {
  /** Se repite todos los meses: guardarlo como fijo. */
  fijo?: boolean;
  /** Al editar un gasto fijo: su monto vale para los meses siguientes. */
  montoEnAdelante?: boolean;
};

/*
  Anotar un gasto sin foto (openspec mis-gastos-y-barra-nueva): super, fecha y
  monto. Tambien gastos que no son del super (gastos-compartidos): el rubro en
  lugar del super y una descripcion opcional. "Con que pagaste" es solo para el
  super: las promos bancarias son de supermercados.

  Carga rapida (carga-rapida-en-gastos): primero "¿Donde o en que?", que
  recuerda el rubro de lo ya anotado; botones para repetir lo ultimo; y una
  casilla para que un gasto que no es del super se anote solo cada mes.

  Con `gasto`, el mismo formulario edita un gasto anotado a mano o uno de otro comercio (bug del 05-12):
  arranca con lo guardado y devuelve el mismo gasto (mismo id) con los cambios.
  Con `semilla`, arranca con lo de ese gasto y la fecha de hoy ("Repetir hoy").
  Una semilla con total 0 deja el monto vacio y una con rubro "" pide elegirlo
  (un ticket de otro comercio sin total, tickets-de-otros-comercios).
*/
export default function AnotarMonto({
  onGuardar,
  onCancelar,
  gasto,
  semilla,
  gastos = [],
  conHogar = true,
}: {
  /** entidad: con que se pago, si se eligio (diseno-v2). */
  onGuardar: (g: Gasto, entidad?: string, opciones?: OpcionesAlGuardar) => void;
  onCancelar: () => void;
  /** El gasto a editar; sin el, se anota uno nuevo. */
  gasto?: Gasto;
  /** Un gasto de base para anotar uno nuevo igual, con la fecha de hoy. */
  semilla?: Gasto;
  /** Los gastos guardados: de ahi salen la memoria y lo ultimo para repetir. */
  gastos?: Gasto[];
  /** false: no se pregunta quien pago (los gastos personales, fuera del hogar). */
  conHogar?: boolean;
}) {
  const base = gasto ?? semilla;
  const [tipo, setTipo] = useState<string>(base?.rubro ?? SUPER);
  const [entidad, setEntidad] = useState(base?.pago?.entidad ?? "");
  const [texto, setTexto] = useState(base ? textoDelGasto(base) : "");
  const [fecha, setFecha] = useState(gasto?.fecha ?? hoyEnArgentina());
  const [montoTexto, setMontoTexto] = useState(base && base.total > 0 ? montoParaEscribir(base.total) : "");
  const [repite, setRepite] = useState(false);
  const [enAdelante, setEnAdelante] = useState(false);
  const monto = leerMonto(montoTexto);
  const esSuper = tipo === SUPER;
  const quienHogar = useQuienPago(gasto ? { pago_de: gasto.pago_de ?? undefined, reparto: gasto.reparto ?? null } : undefined);
  const quien = conHogar ? quienHogar : { ...quienHogar, valor: null, problema: null };
  const idSugerencias = useId();
  const rubros = leerRubros();
  const memoria = useMemo(() => memoriaDeGastos(gastos), [gastos]);
  const sugerencias = useMemo(() => [...new Set([...memoria.values()].map((r) => r.texto))], [memoria]);
  const paraRepetir = useMemo(() => (base ? [] : ultimosParaRepetir(gastos)), [base, gastos]);
  const recuerdo = recuerdoDe(memoria, texto);
  // Un rubro que ya se saco de la lista sigue como opcion en el gasto que lo tiene.
  const rubroSacado = tipo !== SUPER && tipo !== "" && !rubros.some((r) => r.clave === tipo) ? tipo : null;
  const textoLimpio = texto.trim();
  const completo = tipo !== "" && (!esSuper || textoLimpio !== "") && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && monto != null && monto > 0 && !quien.problema;

  const cambiarTexto = (nuevo: string) => {
    setTexto(nuevo);
    // Lo ya anotado pone su rubro; algo nuevo deja el que estaba.
    const r = recuerdoDe(memoria, nuevo);
    if (r) setTipo(r.rubro);
  };

  const repetir = (g: Gasto) => {
    setTipo(g.rubro || SUPER);
    setTexto(textoDelGasto(g));
    setMontoTexto(montoParaEscribir(g.total));
    setEntidad(g.pago?.entidad ?? "");
    setFecha(hoyEnArgentina());
  };

  const descripcion = esSuper ? null : textoLimpio.slice(0, 60) || null;

  return (
    <section className={gasto ? "mt-3" : "tarjeta p-5 sm:p-6 mb-6"}>
      {gasto ? (
        <h3 className="text-base font-bold text-tinta mb-3">Editar el gasto</h3>
      ) : (
        <h2 className="text-lg font-bold text-tinta mb-3">Anotar un gasto</h2>
      )}
      {paraRepetir.length > 0 && (
        <div className="mb-3">
          <p className="text-sm text-tinta-media mb-2">Repetir</p>
          <div className="flex flex-wrap gap-2">
            {paraRepetir.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => repetir(g)}
                className="rounded-full border border-linea bg-papel min-h-10 px-3 text-sm text-tinta text-left max-w-full truncate hover:border-marca"
              >
                {g.rubro ? iconoRubroNoSuper(g.rubro) : "🛒"} {textoDelGasto(g) || nombreRubroNoSuper(g.rubro!)} · <span className="numero">{formatearPesos(g.total)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!completo) return;
          if (gasto) {
            const editado = editarGastoAMano(gasto, { rubro: esSuper ? null : tipo, cadena: textoLimpio, descripcion, fecha, total: monto! });
            onGuardar({ ...editado, ...quien.valor }, esSuper ? entidad || undefined : undefined, gasto.fijo && enAdelante ? { montoEnAdelante: true } : undefined);
          } else if (esSuper) onGuardar({ ...gastoAMano(textoLimpio, fecha, monto!), ...quien.valor }, entidad || undefined);
          else onGuardar({ ...gastoNoSuper(tipo, fecha, monto!, descripcion), ...quien.valor }, undefined, repite ? { fijo: true } : undefined);
        }}
      >
        <label className="grid gap-1 text-sm text-tinta-media sm:col-span-3">
          ¿Dónde o en qué?
          <input
            list={idSugerencias}
            value={texto}
            maxLength={esSuper ? 120 : 60}
            onChange={(e) => cambiarTexto(e.target.value)}
            className="campo"
            placeholder="Coto, Edenor, alquiler…"
          />
          <datalist id={idSugerencias}>
            {sugerencias.map((s) => <option key={s} value={s} />)}
          </datalist>
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Rubro
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="campo">
            {tipo === "" && <option value="" disabled>Elegí el rubro</option>}
            <option value={SUPER}>🛒 Súper</option>
            {rubroSacado && <option value={rubroSacado}>{nombreRubroNoSuper(rubroSacado)}</option>}
            {rubros.map((r) => (
              <option key={r.clave} value={r.clave}>
                {r.icono} {r.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Monto
          <CampoMonto
            valor={montoTexto}
            onCambiar={setMontoTexto}
            className="campo numero"
            placeholder={recuerdo?.total != null ? formatearPesos(recuerdo.total) : "$ 25.000"}
          />
        </label>
        {esSuper && <ConQuePagaste valor={entidad} onCambiar={setEntidad} />}
        {quien.valor && <QuienPago miembros={quien.miembros} valor={quien.valor} onCambiar={quien.setValor} problema={quien.problema} />}
        {!gasto && !esSuper && (
          <label className="sm:col-span-3 flex items-center gap-2 text-sm text-tinta min-h-11">
            <input type="checkbox" checked={repite} onChange={(e) => setRepite(e.target.checked)} className="w-5 h-5 shrink-0" />
            Se repite todos los meses
          </label>
        )}
        {gasto?.fijo && (
          <label className="sm:col-span-3 flex items-center gap-2 text-sm text-tinta min-h-11">
            <input type="checkbox" checked={enAdelante} onChange={(e) => setEnAdelante(e.target.checked)} className="w-5 h-5 shrink-0" />
            Usar este monto de acá en adelante
          </label>
        )}
        <div className="sm:col-span-3 flex flex-wrap gap-2">
          <button type="submit" disabled={!completo} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
            Guardar
          </button>
          <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
            Cancelar
          </button>
        </div>
      </form>
    </section>
  );
}
