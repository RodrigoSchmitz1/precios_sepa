import type { PromoBancaria } from "../types";
import { formatearPesos } from "../utils/formato";
import { mejorDiaDeCadena, nombreDia, textoTopeRestante, textoTopeUsado, type OpcionCadena, type Tarjetas } from "../utils/promosBancarias";
import { InicialDeCadena } from "./gastos/GraficosDelMes";
import { useCadenasTiendaOnline } from "../contexto/useCadenasTiendaOnline";
import { TEXTO_TIENDA_ONLINE } from "../utils/origenPrecio";

/*
  "Otras opciones hoy" en Mi compra (openspec diseno-v2): las otras cadenas de
  la zona con su total y su promo bancaria de hoy, y para cada una el dia de la
  semana en que mas conviene con tus tarjetas. Dos cifras cuando es reintegro.
*/
export default function OtrasOpcionesHoy({
  opciones,
  promosDeLaZona,
  tarjetas,
  combinando,
}: {
  /** Ya sin la opcion de la cifra principal, ordenadas por costo final. */
  opciones: OpcionCadena[];
  /** Todas las promos vigentes de las cadenas de la zona, con nombres de pantalla. */
  promosDeLaZona: PromoBancaria[];
  tarjetas: Tarjetas;
  /** Cada producto donde esta mas barato, en varias cadenas de la zona (si baja el total). */
  combinando?: number | null;
}) {
  const tiendaOnline = useCadenasTiendaOnline();
  if (opciones.length === 0) return null;
  return (
    <section aria-labelledby="titulo-otras-opciones" className="mb-5">
      <h3 id="titulo-otras-opciones" className="text-base font-bold text-tinta mb-1">
        Otras opciones hoy
      </h3>
      <ul className="divide-y divide-linea">
        {opciones.map((o) => {
          const dia = !o.pago ? mejorDiaDeCadena(o.cadena.total, o.cadena.cadena, promosDeLaZona, tarjetas) : null;
          return (
            <li key={o.cadena.cadena} className="flex items-center gap-3 py-2.5">
              <InicialDeCadena cadena={o.cadena.cadena} />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-tinta truncate">{o.cadena.cadena}</span>
                <span className="block text-xs text-tinta-suave">
                  {o.pago && o.promo
                    ? `Hoy ${o.promo.porcentaje}% con ${o.promo.entidad}${(() => {
                        const queda = textoTopeRestante(o.promo, o.pago, formatearPesos);
                        return queda ? ` · ${queda}` : "";
                      })()}`
                    : o.topeUsado
                      ? `${o.topeUsado.promo.entidad}: ${textoTopeUsado(o.topeUsado.periodo)}`
                      : dia
                      ? `Los ${nombreDia(dia.dia)} con ${dia.promo.entidad}: ${formatearPesos(dia.pago.pagaEnCaja)}${dia.pago.teDevuelven ? ` y te devuelven ${formatearPesos(dia.pago.teDevuelven)}` : ""}`
                      : tarjetas.entidades.length > 0
                        ? "Sin promo con tus tarjetas esta semana"
                        : "Precio de lista"}
                  {tiendaOnline.has(o.cadena.cadena) && ` · ${TEXTO_TIENDA_ONLINE}`}
                </span>
              </span>
              <span className="text-right shrink-0">
                <span className="block text-sm font-bold text-tinta numero">{formatearPesos(o.pago ? o.pago.pagaEnCaja : o.cadena.total)}</span>
                {o.pago && o.pago.teDevuelven > 0 && (
                  <span className="block text-[11px] font-semibold text-ahorro numero">te devuelven {formatearPesos(o.pago.teDevuelven)}</span>
                )}
              </span>
            </li>
          );
        })}
        {combinando ? (
          <li className="flex items-center gap-3 py-2.5">
            <span aria-hidden="true" className="w-10 h-10 rounded-xl grid place-items-center bg-papel-hundido text-lg shrink-0">🧭</span>
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-tinta">Cada cosa donde está más barata</span>
              <span className="block text-xs text-tinta-suave">yendo a más de un súper, a precio de lista</span>
            </span>
            <span className="text-sm font-bold text-tinta numero shrink-0">{formatearPesos(combinando)}</span>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
