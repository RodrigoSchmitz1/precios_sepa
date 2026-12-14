import { useState } from "react";
import type { GastoFijo } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { iconoRubroNoSuper, nombreRubroNoSuper } from "../../utils/rubrosNoSuper";
import { leerMonto, montoParaEscribir } from "./monto";
import CampoMonto from "./CampoMonto";
import ComoSeCalcula from "../paneles/ComoSeCalcula";

/*
  Tus gastos fijos (openspec carga-rapida-en-gastos): los que se anotan solos
  cada mes. Cambiar el monto o el dia vale para los meses siguientes; dejar de
  repetir no borra los gastos ya anotados. Sin fijos, la tarjeta no se muestra.
*/
export default function TusGastosFijos({ fijos, onCambiar }: { fijos: GastoFijo[]; onCambiar: (lista: GastoFijo[]) => void }) {
  const [editando, setEditando] = useState<string | null>(null);
  const [sacando, setSacando] = useState<string | null>(null);
  if (fijos.length === 0) return null;

  return (
    <section className="tarjeta p-5 sm:p-6 mb-6" aria-labelledby="titulo-fijos">
      <h2 id="titulo-fijos" className="text-base font-bold text-tinta mb-1">Tus gastos fijos</h2>
      <p className="text-sm text-tinta-media">Se anotan solos cada mes.</p>
      <div className="mb-3">
        <ComoSeCalcula>
          <p>Si un mes cambia el monto, editá ese gasto.</p>
        </ComoSeCalcula>
      </div>
      <ul className="divide-y divide-linea">
        {fijos.map((f) => (
          <li key={f.id} className="py-2">
            <div className="flex items-center gap-3 min-h-12">
              <span aria-hidden="true" className="w-10 h-10 rounded-xl grid place-items-center bg-papel-hundido text-lg shrink-0">
                {iconoRubroNoSuper(f.rubro)}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-base font-semibold text-tinta truncate">
                  {nombreRubroNoSuper(f.rubro)}
                  {f.descripcion ? ` · ${f.descripcion}` : ""}
                </span>
                <span className="block text-xs text-tinta-suave">el día {f.dia} de cada mes</span>
              </span>
              <span className="text-base font-bold text-tinta numero shrink-0">{formatearPesos(f.monto)}</span>
            </div>
            {editando === f.id ? (
              <EditarFijo
                fijo={f}
                onGuardar={(cambiado) => {
                  onCambiar(fijos.map((x) => (x.id === f.id ? cambiado : x)));
                  setEditando(null);
                }}
                onCancelar={() => setEditando(null)}
              />
            ) : sacando === f.id ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-tinta">¿Dejar de repetirlo? Los gastos ya anotados quedan.</span>
                <button type="button" onClick={() => { onCambiar(fijos.filter((x) => x.id !== f.id)); setSacando(null); }} className="text-alerta font-bold min-h-11 px-3">
                  Sí, dejar de repetir
                </button>
                <button type="button" onClick={() => setSacando(null)} className="text-tinta-media font-semibold min-h-11 px-3">No</button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-x-4">
                <button type="button" onClick={() => { setEditando(f.id); setSacando(null); }} className="text-sm font-semibold text-marca min-h-11 px-1">
                  Cambiar monto o día
                </button>
                <button type="button" onClick={() => { setSacando(f.id); setEditando(null); }} className="text-sm font-semibold text-tinta-media min-h-11 px-1">
                  Dejar de repetir
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function EditarFijo({ fijo, onGuardar, onCancelar }: { fijo: GastoFijo; onGuardar: (f: GastoFijo) => void; onCancelar: () => void }) {
  const [montoTexto, setMontoTexto] = useState(montoParaEscribir(fijo.monto));
  const [diaTexto, setDiaTexto] = useState(String(fijo.dia));
  const monto = leerMonto(montoTexto);
  const dia = Number(diaTexto);
  const completo = monto != null && monto > 0 && Number.isInteger(dia) && dia >= 1 && dia <= 31;
  return (
    <form
      className="grid gap-3 grid-cols-2 mt-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (completo) onGuardar({ ...fijo, monto: monto!, dia, actualizado: Date.now() });
      }}
    >
      <label className="grid gap-1 text-sm text-tinta-media">
        Monto
        <CampoMonto valor={montoTexto} onCambiar={setMontoTexto} className="campo numero" />
      </label>
      <label className="grid gap-1 text-sm text-tinta-media">
        Día del mes
        <input type="number" inputMode="numeric" min={1} max={31} value={diaTexto} onChange={(e) => setDiaTexto(e.target.value)} className="campo numero" />
      </label>
      <div className="col-span-2 flex flex-wrap gap-2">
        <button type="submit" disabled={!completo} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          Guardar
        </button>
        <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
          Cancelar
        </button>
      </div>
    </form>
  );
}
