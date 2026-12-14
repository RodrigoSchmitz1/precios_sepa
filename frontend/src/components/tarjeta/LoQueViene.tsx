import { useState } from "react";
import { useAlVerse } from "../../contexto/useAlVerse";
import { nombreDelMes, type MesAPagar } from "../../utils/tarjetaCredito";
import BarraAnimada from "../paneles/BarraAnimada";
import { importe, pesosYDolares } from "./formato";

/*
  Lo que viene (openspec tarjeta-de-credito): una linea de meses desde el actual,
  con una barra por mes proporcional a los pesos (los dolares van aparte, no
  suman a la barra). Tocar un mes abre su total por tarjeta y sus cuotas.
*/
const ALTO_MAXIMO = 72;

export default function LoQueViene({ meses, mesActual, variasTarjetas }: { meses: MesAPagar[]; mesActual: string; variasTarjetas: boolean }) {
  const anio = Number(mesActual.slice(0, 4));
  const { ref, visible } = useAlVerse("tarjeta.meses");
  const [elegido, setElegido] = useState<string | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const abierto = cerrado ? undefined : (meses.find((m) => m.mes === elegido) ?? meses[0]);
  const maximo = Math.max(...meses.map((m) => m.pesos), 1);

  return (
    <section aria-labelledby="titulo-lo-que-viene" className="mb-6">
      <h2 id="titulo-lo-que-viene" className="text-lg font-bold text-tinta mb-2">
        Lo que viene
      </h2>
      {meses.length === 0 ? (
        <p className="text-sm text-tinta-media">No tenés cuotas por pagar desde este mes.</p>
      ) : (
        <ul ref={ref} aria-label="Meses" className="tarjeta flex gap-1 overflow-x-auto p-2">
          {meses.map((m) => (
            <li key={m.mes} className="shrink-0 w-24 flex">
              <button
                type="button"
                aria-expanded={abierto?.mes === m.mes}
                onClick={() => {
                  setCerrado(abierto?.mes === m.mes);
                  setElegido(m.mes);
                }}
                className={`w-full flex flex-col items-center rounded-xl px-1 py-2 text-center ${abierto?.mes === m.mes ? "bg-marca-tenue" : ""}`}
              >
                <span className="text-xs font-bold text-tinta-media first-letter:uppercase">{nombreDelMes(m.mes, anio)}</span>
                <span className="numero text-xs font-bold text-tinta">{pesosYDolares(m.pesos, m.dolares)}</span>
                <span className="mt-auto w-full flex flex-col items-center justify-end pt-2">
                  {m.terminan.length > 0 && (
                    <span className="mb-1 text-[11px] leading-tight font-semibold text-ahorro line-clamp-3 break-words">
                      Terminás: {m.terminan.map((c) => c.comercio).join(", ")}
                    </span>
                  )}
                  <span data-alto={Math.round((m.pesos / maximo) * ALTO_MAXIMO)} className="flex w-8" style={{ height: Math.max(2, (m.pesos / maximo) * ALTO_MAXIMO) }}>
                    <BarraAnimada fraccion={1} color="var(--color-marca)" visible={visible} desde="abajo" className="w-full h-full rounded-t-md" />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {abierto && (
        <div className="tarjeta mt-2 px-4 py-3" aria-live="polite">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-bold text-tinta first-letter:uppercase">
              {nombreDelMes(abierto.mes, anio)}
              {abierto.mes === mesActual && <span className="ml-1 text-xs font-semibold text-tinta-media">(este mes)</span>}
            </span>
            <span className="numero font-bold text-tinta">{pesosYDolares(abierto.pesos, abierto.dolares)}</span>
          </p>
          {variasTarjetas && (
            <p className="text-xs text-tinta-media">{abierto.porTarjeta.map((t) => `${t.tarjeta.nombre}: ${pesosYDolares(t.pesos, t.dolares)}`).join(" · ")}</p>
          )}
          <ul className="mt-2 grid gap-1 text-sm">
            {abierto.cuotas.map((q) => (
              <li key={q.consumo.id} className="flex justify-between gap-3">
                <span className="min-w-0 text-tinta break-words">
                  {q.consumo.comercio}
                  <span className="text-tinta-media">
                    {q.consumo.cuotas > 1 ? ` · cuota ${q.numero} de ${q.consumo.cuotas}` : " · 1 pago"}
                    {variasTarjetas && ` · ${abierto.porTarjeta.find((t) => t.tarjeta.id === q.consumo.tarjeta)?.tarjeta.nombre ?? ""}`}
                  </span>
                </span>
                <span className="numero shrink-0 text-tinta">{importe(q.monto, q.consumo.moneda)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
