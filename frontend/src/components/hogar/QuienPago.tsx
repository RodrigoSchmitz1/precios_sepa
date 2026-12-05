import { useState } from "react";
import { esPartesIguales, type QuienPagoValor } from "../../utils/reparto";
import type { Miembro } from "../../utils/saldoHogar";

/*
  "¿Quién pagó?" y "¿Cómo se reparte?" en el formulario y en la edicion de un
  gasto del hogar (openspec gastos-compartidos). Fuera de un hogar no se muestra.
*/
type Modo = "iguales" | "uno" | "porcentajes";

function modoDe(reparto: Record<string, number> | null, miembros: Miembro[]): Modo {
  if (esPartesIguales(reparto, miembros)) return "iguales";
  return Object.values(reparto ?? {}).filter((v) => v > 0).length === 1 ? "uno" : "porcentajes";
}

export default function QuienPago({
  miembros,
  valor,
  onCambiar,
  problema,
}: {
  miembros: Miembro[];
  valor: QuienPagoValor;
  onCambiar: (v: QuienPagoValor) => void;
  problema: string | null;
}) {
  const [modo, setModo] = useState<Modo>(() => modoDe(valor.reparto, miembros));
  const [textos, setTextos] = useState<Record<string, string>>(() =>
    Object.fromEntries(miembros.map((m) => [m.uid, valor.reparto?.[m.uid] != null ? String(Math.round(valor.reparto[m.uid] * 100) / 100) : String(Math.round(100 / Math.max(1, miembros.length)))])),
  );
  const uno = modo === "uno" ? Object.entries(valor.reparto ?? {}).find(([, v]) => v > 0)?.[0] ?? miembros[0]?.uid : miembros[0]?.uid;

  const elegirModo = (m: Modo) => {
    setModo(m);
    if (m === "iguales") onCambiar({ ...valor, reparto: null });
    if (m === "uno") onCambiar({ ...valor, reparto: { [uno ?? valor.pago_de]: 100 } });
    if (m === "porcentajes") onCambiar({ ...valor, reparto: Object.fromEntries(miembros.map((x) => [x.uid, Number(textos[x.uid]?.replace(",", ".")) || 0])) });
  };

  return (
    <fieldset className="grid gap-2 sm:col-span-3 rounded-2xl border border-linea p-3">
      <legend className="px-1 text-sm font-semibold text-tinta">Hogar</legend>
      <label className="grid gap-1 text-sm text-tinta-media">
        ¿Quién pagó?
        <select value={valor.pago_de} onChange={(e) => onCambiar({ ...valor, pago_de: e.target.value })} className="campo">
          {miembros.map((m) => (
            <option key={m.uid} value={m.uid}>
              {m.nombre}
            </option>
          ))}
        </select>
      </label>
      <div role="radiogroup" aria-label="Cómo se reparte" className="flex flex-wrap gap-2">
        {(
          [
            ["iguales", miembros.length === 2 ? "Mitad y mitad" : "Partes iguales"],
            ["uno", "Todo para uno"],
            ["porcentajes", "Porcentajes"],
          ] as [Modo, string][]
        ).map(([m, etiqueta]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={modo === m}
            onClick={() => elegirModo(m)}
            className={`rounded-full min-h-10 px-3 text-sm font-semibold border ${modo === m ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta-media border-linea"}`}
          >
            {etiqueta}
          </button>
        ))}
      </div>
      {modo === "uno" && (
        <label className="grid gap-1 text-sm text-tinta-media">
          ¿Para quién?
          <select value={uno} onChange={(e) => onCambiar({ ...valor, reparto: { [e.target.value]: 100 } })} className="campo">
            {miembros.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.nombre}
              </option>
            ))}
          </select>
        </label>
      )}
      {modo === "porcentajes" && (
        <div className="grid grid-cols-2 gap-2">
          {miembros.map((m) => (
            <label key={m.uid} className="grid gap-1 text-sm text-tinta-media min-w-0">
              <span className="truncate">{m.nombre} (%)</span>
              <input
                inputMode="decimal"
                value={textos[m.uid] ?? ""}
                onChange={(e) => {
                  const nuevos = { ...textos, [m.uid]: e.target.value };
                  setTextos(nuevos);
                  onCambiar({ ...valor, reparto: Object.fromEntries(miembros.map((x) => [x.uid, Number(nuevos[x.uid]?.replace(",", ".")) || 0])) });
                }}
                className="campo numero"
              />
            </label>
          ))}
        </div>
      )}
      {problema && (
        <p role="alert" className="text-sm font-semibold text-alerta">
          {problema}
        </p>
      )}
    </fieldset>
  );
}
