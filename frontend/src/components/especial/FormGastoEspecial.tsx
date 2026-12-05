import { useId, useState } from "react";
import { hoyEnArgentina } from "../../utils/gastos";
import type { GastoEspecial, Participante } from "../../utils/especial";
import CampoMonto from "../gastos/CampoMonto";
import { leerMonto, montoParaEscribir } from "../gastos/monto";

/*
  Anotar o editar un gasto de un gasto especial (openspec gasto-especial):
  descripcion, monto, fecha, quien pago (la persona del telefono por defecto) y
  entre quienes se reparte (todos por defecto, en partes iguales).
*/
export type DatosGastoEspecial = Pick<GastoEspecial, "descripcion" | "monto" | "fecha" | "pago_de" | "entre">;

export default function FormGastoEspecial({
  participantes,
  yo,
  gasto,
  ocupado,
  onGuardar,
  onCancelar,
}: {
  participantes: Participante[];
  yo: string | null;
  gasto?: GastoEspecial;
  ocupado: boolean;
  onGuardar: (d: DatosGastoEspecial) => void;
  onCancelar: () => void;
}) {
  const [descripcion, setDescripcion] = useState(gasto?.descripcion ?? "");
  const [montoTexto, setMontoTexto] = useState(gasto ? montoParaEscribir(gasto.monto) : "");
  const [fecha, setFecha] = useState(gasto?.fecha ?? hoyEnArgentina());
  const [pagoDe, setPagoDe] = useState(gasto?.pago_de ?? yo ?? participantes[0]?.id ?? "");
  const [entre, setEntre] = useState<string[]>(gasto?.entre ?? participantes.map((p) => p.id));
  const idMonto = useId();
  const monto = leerMonto(montoTexto);
  const completo = descripcion.trim() !== "" && monto != null && monto > 0 && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && !!pagoDe && entre.length > 0;
  const parte = monto && entre.length ? monto / entre.length : null;

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (completo && !ocupado) onGuardar({ descripcion: descripcion.trim(), monto: monto!, fecha, pago_de: pagoDe, entre: participantes.filter((p) => entre.includes(p.id)).map((p) => p.id) });
      }}
    >
      <label className="grid gap-1 text-sm text-tinta-media">
        ¿Qué fue?
        <input value={descripcion} maxLength={60} onChange={(e) => setDescripcion(e.target.value)} className="campo" placeholder="Cabaña, nafta, súper…" />
      </label>
      <div className="grid gap-3 grid-cols-2">
        <div className="grid gap-1 text-sm text-tinta-media">
          <label htmlFor={idMonto}>Monto</label>
          <CampoMonto id={idMonto} valor={montoTexto} onCambiar={setMontoTexto} className="campo numero" placeholder="$ 25.000" />
        </div>
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo" />
        </label>
      </div>
      <label className="grid gap-1 text-sm text-tinta-media">
        ¿Quién pagó?
        <select value={pagoDe} onChange={(e) => setPagoDe(e.target.value)} className="campo">
          {participantes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm text-tinta-media mb-1">
          ¿Entre quiénes?{" "}
          <button
            type="button"
            onClick={() => setEntre(entre.length === participantes.length ? [] : participantes.map((p) => p.id))}
            className="font-semibold text-marca underline underline-offset-2"
          >
            {entre.length === participantes.length ? "Ninguno" : "Todos"}
          </button>
        </legend>
        <div className="flex flex-wrap gap-2">
          {participantes.map((p) => {
            const marcado = entre.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={marcado}
                onClick={() => setEntre(marcado ? entre.filter((x) => x !== p.id) : [...entre, p.id])}
                className={`rounded-full min-h-11 px-4 text-sm font-semibold border ${marcado ? "fondo-marca text-white border-transparent" : "bg-papel text-tinta border-linea-fuerte"}`}
              >
                {p.nombre}
              </button>
            );
          })}
        </div>
        {parte != null && (
          <p className="mt-1 text-xs text-tinta-media">
            A cada uno le tocan{" "}
            <span className="numero">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(parte)}</span>.
          </p>
        )}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!completo || ocupado} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          {ocupado ? "Guardando…" : "Guardar"}
        </button>
        <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
          Cancelar
        </button>
      </div>
    </form>
  );
}
