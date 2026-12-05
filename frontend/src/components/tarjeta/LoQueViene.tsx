import { nombreDelMes, type MesAPagar } from "../../utils/tarjetaCredito";
import { importe, pesosYDolares } from "./formato";

/*
  Lo que viene (openspec tarjeta-de-credito): cuanto se paga cada mes desde el
  actual, por tarjeta y con los dolares aparte. Cada mes se abre para ver sus
  cuotas y que consumos terminan ahi.
*/
export default function LoQueViene({ meses, mesActual, variasTarjetas }: { meses: MesAPagar[]; mesActual: string; variasTarjetas: boolean }) {
  const anio = Number(mesActual.slice(0, 4));
  if (meses.length === 0) {
    return (
      <section aria-labelledby="titulo-lo-que-viene" className="mb-6">
        <h2 id="titulo-lo-que-viene" className="text-lg font-bold text-tinta mb-2">
          Lo que viene
        </h2>
        <p className="text-sm text-tinta-media">No tenés cuotas por pagar desde este mes.</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="titulo-lo-que-viene" className="mb-6">
      <h2 id="titulo-lo-que-viene" className="text-lg font-bold text-tinta mb-2">
        Lo que viene
      </h2>
      <ul className="grid gap-2">
        {meses.map((m) => (
          <li key={m.mes}>
            <details className="tarjeta px-4 py-3">
              <summary className="cursor-pointer list-none min-h-11 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-bold text-tinta first-letter:uppercase">
                  {nombreDelMes(m.mes, anio)}
                  {m.mes === mesActual && <span className="ml-1 text-xs font-semibold text-tinta-media">(este mes)</span>}
                </span>
                <span className="numero font-bold text-tinta">{pesosYDolares(m.pesos, m.dolares)}</span>
                {variasTarjetas && (
                  <span className="basis-full text-xs text-tinta-media">
                    {m.porTarjeta.map((t) => `${t.tarjeta.nombre}: ${pesosYDolares(t.pesos, t.dolares)}`).join(" · ")}
                  </span>
                )}
                {m.terminan.length > 0 && (
                  <span className="basis-full text-xs font-semibold text-ahorro">Terminás: {m.terminan.map((c) => c.comercio).join(", ")}</span>
                )}
              </summary>
              <ul className="mt-2 grid gap-1 text-sm">
                {m.cuotas.map((q) => (
                  <li key={q.consumo.id} className="flex justify-between gap-3">
                    <span className="min-w-0 text-tinta">
                      {q.consumo.comercio}
                      <span className="text-tinta-media">
                        {q.consumo.cuotas > 1 ? ` · cuota ${q.numero} de ${q.consumo.cuotas}` : " · 1 pago"}
                        {variasTarjetas && ` · ${m.porTarjeta.find((t) => t.tarjeta.id === q.consumo.tarjeta)?.tarjeta.nombre ?? ""}`}
                      </span>
                    </span>
                    <span className="numero shrink-0 text-tinta">{importe(q.monto, q.consumo.moneda)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
