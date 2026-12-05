import { useState } from "react";
import type { Gasto } from "../../types";
import { gastoAMano, gastoNoSuper, hoyEnArgentina } from "../../utils/gastos";
import { leerRubros } from "../../utils/rubrosNoSuper";
import { leerMonto } from "./monto";
import ConQuePagaste from "./ConQuePagaste";
import QuienPago from "../hogar/QuienPago";
import { useQuienPago } from "../../contexto/useQuienPago";

const SUPERS = ["Carrefour", "Coto", "Día", "Jumbo", "Disco", "Vea", "Changomas", "La Anónima", "Cooperativa Obrera", "Chino del barrio"];
const SUPER = "super";

/*
  Anotar un gasto sin foto (openspec mis-gastos-y-barra-nueva): super, fecha y
  monto. Tambien gastos que no son del super (gastos-compartidos): el rubro en
  lugar del super y una descripcion opcional. "Con que pagaste" es solo para el
  super: las promos bancarias son de supermercados.
*/
export default function AnotarMonto({
  onGuardar,
  onCancelar,
}: {
  /** entidad: con que se pago, si se eligio (diseno-v2). */
  onGuardar: (g: Gasto, entidad?: string) => void;
  onCancelar: () => void;
}) {
  const [tipo, setTipo] = useState<string>(SUPER);
  const [entidad, setEntidad] = useState("");
  const [cadena, setCadena] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState(hoyEnArgentina());
  const [montoTexto, setMontoTexto] = useState("");
  const monto = leerMonto(montoTexto);
  const esSuper = tipo === SUPER;
  const quien = useQuienPago();
  const completo = (!esSuper || cadena.trim() !== "") && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && monto != null && monto > 0 && !quien.problema;

  return (
    <section className="tarjeta p-5 sm:p-6 mb-6">
      <h2 className="text-lg font-bold text-tinta mb-3">Anotar un gasto</h2>
      <form
        className="grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!completo) return;
          if (esSuper) onGuardar({ ...gastoAMano(cadena.trim(), fecha, monto!), ...quien.valor }, entidad || undefined);
          else onGuardar({ ...gastoNoSuper(tipo, fecha, monto!, descripcion), ...quien.valor });
        }}
      >
        <label className="grid gap-1 text-sm text-tinta-media sm:col-span-3">
          ¿En qué?
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="campo">
            <option value={SUPER}>🛒 Súper</option>
            {leerRubros().map((r) => (
              <option key={r.clave} value={r.clave}>
                {r.icono} {r.nombre}
              </option>
            ))}
          </select>
        </label>
        {esSuper ? (
          <label className="grid gap-1 text-sm text-tinta-media">
            Súper
            <input list="supers-gastos" value={cadena} onChange={(e) => setCadena(e.target.value)} className="campo" placeholder="Coto, Día…" />
            <datalist id="supers-gastos">
              {SUPERS.map((s) => <option key={s} value={s} />)}
            </datalist>
          </label>
        ) : (
          <label className="grid gap-1 text-sm text-tinta-media">
            Detalle (opcional)
            <input value={descripcion} maxLength={60} onChange={(e) => setDescripcion(e.target.value)} className="campo" placeholder="Luz, nafta, cumple…" />
          </label>
        )}
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Monto
          <input inputMode="decimal" value={montoTexto} onChange={(e) => setMontoTexto(e.target.value)} className="campo numero" placeholder="$ 25.000" />
        </label>
        {esSuper && <ConQuePagaste valor={entidad} onCambiar={setEntidad} />}
        {quien.valor && <QuienPago miembros={quien.miembros} valor={quien.valor} onCambiar={quien.setValor} problema={quien.problema} />}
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
