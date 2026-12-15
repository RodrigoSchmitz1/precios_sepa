/*
  Lo que ahorraste (openspec diseno-v2): promos de gondola de los tickets mas
  promos de tu banco o billetera, guardadas con cada gasto cuando dijiste con
  que pagaste. El ahorro del banco se calcula al guardar y queda congelado:
  las promos cambian cada mes y un gasto viejo no se recalcula con las nuevas.
*/
import type { Gasto, PromoBancaria } from "../types";
import type { Comparacion } from "./comparacionTicket";
import { diaDeLaSemana, opcionesDeCadena, type Tarjetas } from "./promosBancarias";
import { fechasDeAcreditacion, topeRestante, valeEnElGasto } from "./topes";

/**
 * El dato de pago a guardar con un gasto pagado con `entidad`, o undefined si
 * ese dia no habia promo de esa entidad en esa cadena. El ahorro es el % sobre
 * el total anotado, con el tope aplicado. Con un descuento en caja el total del
 * ticket puede ser el ya descontado, y entonces el ahorro real es algo mayor:
 * se elige quedarse corto antes que exagerar lo que ahorraste.
 *
 * Con `otros` (los demas gastos) un tope por dia, semana o mes se toma por lo
 * que dejaron los gastos de ese periodo de la misma persona (`yo`, null sin
 * hogar), y se guarda una foto de la promo: id, tope y, si es reintegro, entre
 * que fechas se espera (openspec tope-restante-y-reintegro-esperado).
 */
export function pagoDelGasto(
  gasto: Gasto,
  entidad: string,
  promos: PromoBancaria[],
  tarjetas: Tarjetas | null,
  otros: Gasto[] = [],
  yo: string | null = null
): Gasto["pago"] {
  const dia = diaDeLaSemana(gasto.fecha);
  const candidatas = promos.filter(
    (p) =>
      p.entidad === entidad &&
      p.dias.includes(dia) &&
      p.vigente_desde <= gasto.fecha &&
      gasto.fecha <= p.vigente_hasta &&
      p.canal !== "online" &&
      !(p.rubros && p.rubros.length > 0) &&
      (!p.segmento || (tarjetas?.segmentos ?? []).includes(p.segmento)) &&
      valeEnElGasto(p, gasto)
  );
  let mejor: NonNullable<Gasto["pago"]> | undefined;
  for (const p of candidatas) {
    if (p.compra_minima && gasto.total < p.compra_minima) continue;
    const bruto = Math.round(gasto.total * (p.porcentaje / 100));
    const tope = topeRestante(p, otros, gasto.fecha, yo, promos, gasto.id) ?? p.tope;
    const ahorro = tope !== null ? Math.min(bruto, tope) : bruto;
    if (!mejor || ahorro > mejor.ahorro) {
      mejor = {
        entidad,
        tipo: p.tipo,
        porcentaje: p.porcentaje,
        ahorro,
        promo_id: p.id,
        tope: p.tope,
        tope_periodo: p.tope ? p.tope_periodo ?? "compra" : null,
        ...(p.tipo === "reintegro" ? fechasDeAcreditacion(gasto.fecha, p) : {}),
      };
    }
  }
  return mejor;
}

/** Lo que de verdad te ahorro el banco en un gasto: un reintegro marcado como
 *  que no llego no se ahorro. */
export function ahorroDelBanco(gasto: Gasto): number {
  const pago = gasto.pago;
  if (!pago || (pago.tipo === "reintegro" && pago.recibido === "no")) return 0;
  return pago.ahorro;
}

/** Lo que ahorraste en el mes: descuentos impresos en los tickets y promos de tu banco. */
export function ahorroDelMes(gastos: Gasto[]): { gondola: number; banco: number; total: number; conPago: number } {
  let gondola = 0;
  let banco = 0;
  let conPago = 0;
  for (const g of gastos) {
    if (g.origen === "foto") gondola += g.descuentos.reduce((s, d) => s + d.importe, 0);
    if (g.pago) {
      banco += ahorroDelBanco(g);
      conPago += 1;
    }
  }
  gondola = Math.round(gondola);
  banco = Math.round(banco);
  return { gondola, banco, total: gondola + banco, conPago };
}

/**
 * Cuanto mas podias ahorrar en el mes (openspec diseno-v2): en cada ticket con
 * foto que se puede comparar, la diferencia entre lo que pagaste a precio de
 * lista y la cadena mas barata de la zona con la mejor promo de tus tarjetas ese
 * dia de la semana. Solo las diferencias a favor. null si ningun ticket se puede
 * comparar.
 */
export function podiasAhorrar(
  comparaciones: { gasto: Gasto; comparacion: Comparacion }[],
  promosPantalla: PromoBancaria[],
  tarjetas: Tarjetas | null
): number | null {
  let suma = 0;
  let comparables = 0;
  for (const { gasto, comparacion } of comparaciones) {
    if (comparacion.estado !== "ok") continue;
    comparables += 1;
    const dia = diaDeLaSemana(gasto.fecha);
    const mias = tarjetas && tarjetas.entidades.length > 0 ? promosPantalla.filter((p) => p.dias.includes(dia) && tarjetas.entidades.includes(p.entidad)) : [];
    const { mejor } = opcionesDeCadena(comparacion.total, comparacion.cadena, mias, tarjetas);
    const conPromo = mejor && mejor.pago.estado === "ok" ? mejor.pago.pagaEnCaja - mejor.pago.teDevuelven : comparacion.total;
    const pagado = comparacion.pagado - ahorroDelBanco(gasto);
    suma += Math.max(0, pagado - conPromo);
  }
  return comparables > 0 ? Math.round(suma) : null;
}
