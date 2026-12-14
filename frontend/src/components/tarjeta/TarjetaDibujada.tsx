import { nombreDelMes, type TarjetaCredito } from "../../utils/tarjetaCredito";
import CifraAnimada from "../paneles/CifraAnimada";
import { fondoDeTarjeta } from "./colores";
import { importe } from "./formato";

export type ProximoPago = { mes: string; pesos: number; dolares: number };

/* Una tarjeta dibujada como la fisica (proporcion 85,6 x 54), con lo que se paga en el proximo resumen. */
export default function TarjetaDibujada({
  tarjeta,
  indice,
  pago,
  mesActual,
  ejemplo = false,
}: {
  tarjeta: TarjetaCredito;
  indice: number;
  /** null: no tiene cuotas por pagar. */
  pago: ProximoPago | null;
  mesActual: string;
  ejemplo?: boolean;
}) {
  const soloDolares = !!pago && pago.pesos <= 0 && pago.dolares > 0;
  return (
    <article
      aria-label={ejemplo ? "Tarjeta de ejemplo" : tarjeta.nombre}
      className="aspect-[85.6/54] w-full rounded-2xl p-4 sm:p-5 flex flex-col justify-between text-white border border-white/15"
      style={{ backgroundImage: fondoDeTarjeta(indice) }}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold min-w-0 break-words">{tarjeta.nombre}</h2>
        {ejemplo ? (
          <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold uppercase text-tinta">Ejemplo</span>
        ) : (
          <span aria-hidden="true" className="shrink-0 w-9 h-7 rounded-md bg-gradient-to-br from-[#f6e3a1] to-[#b8952e]" />
        )}
      </div>
      <p className="text-sm font-semibold text-white/85">
        {pago ? (pago.mes === mesActual ? "Pagás este mes" : `Pagás en ${nombreDelMes(pago.mes, Number(mesActual.slice(0, 4)))}`) : "Sin cuotas por pagar"}{" "}
        <span className="block text-3xl font-extrabold text-white numero tracking-tight break-words">
          {soloDolares ? (
            <CifraAnimada valor={pago.dolares} clave={`tarjeta.${tarjeta.id}`} formato={(n) => importe(n, "USD")} />
          ) : (
            <CifraAnimada valor={pago?.pesos ?? 0} clave={`tarjeta.${tarjeta.id}`} formato={(n) => importe(n)} />
          )}
          {!!pago && !soloDolares && pago.dolares > 0 && <span className="block text-base">y {importe(pago.dolares, "USD")}</span>}
        </span>
      </p>
      <p className="text-xs text-white/85">Cierra el {tarjeta.cierre} de cada mes</p>
    </article>
  );
}
