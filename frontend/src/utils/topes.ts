/*
  Cuanto tope queda en cada promo bancaria (openspec tope-restante-y-reintegro-
  esperado). Una sola regla para Mi compra, la portada, las promos de hoy y el
  guardado de gastos: el tope de un periodo (dia, semana de lunes a domingo o
  mes calendario) menos el ahorro guardado en los gastos de ese periodo que
  usaron esa promo. El tope es de cada titular: en un hogar solo cuentan los
  gastos que pago la persona.

  El calculo usa la foto de la promo guardada con cada gasto (promo_id, tope y
  periodo), no la promo vigente: las promos cambian cada mes. Un gasto viejo
  sin esa foto se empareja con una promo vigente solo si hay exactamente una
  candidata; si no, no resta tope.
*/
import type { Gasto, PagoDelGasto, PromoBancaria } from "../types";
import { nombreCadena } from "./nombres";
import { diaDeLaSemana, plazoDeReintegro } from "./promosBancarias";

export type PeriodoTope = "dia" | "semana" | "mes";

const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Si una promo vale en la cadena del gasto (nombres de SEPA del ticket o el super anotado). */
export function valeEnElGasto(promo: PromoBancaria, gasto: Gasto): boolean {
  const delGasto = new Set([...gasto.cadenas_sepa, gasto.cadena].map(normal));
  return promo.cadenas.some((c) => delGasto.has(normal(c)) || delGasto.has(normal(nombreCadena(c))));
}

/** Una fecha AAAA-MM-DD corrida n dias, sin new Date("AAAA-MM-DD"). */
export function sumarDias(fecha: string, n: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** El lunes de la semana de una fecha. */
export function lunesDe(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay(); // 0 domingo
  return sumarDias(fecha, dia === 0 ? -6 : 1 - dia);
}

export function esPeriodo(p: PromoBancaria["tope_periodo"] | undefined): p is PeriodoTope {
  return p === "dia" || p === "semana" || p === "mes";
}

/** La clave del periodo de una fecha: "d:2026-12-07", "s:2026-12-07" (el lunes) o "m:2026-12". */
export function periodoDe(fecha: string, periodo: PeriodoTope): string {
  if (periodo === "dia") return `d:${fecha}`;
  if (periodo === "semana") return `s:${lunesDe(fecha)}`;
  return `m:${fecha.slice(0, 7)}`;
}

/** "esta semana", "hoy", "este mes". */
export function textoPeriodo(periodo: PeriodoTope): string {
  return { dia: "hoy", semana: "esta semana", mes: "este mes" }[periodo];
}

export type FotoDePromo = { promo_id: string; tope: number; tope_periodo: PeriodoTope };

/**
 * La promo con tope por periodo que uso un gasto: la foto guardada o, en un
 * gasto viejo, la unica promo vigente que coincide. null si no tiene tope por
 * periodo o no se puede saber.
 */
export function fotoDelGasto(gasto: Gasto, promos: PromoBancaria[]): FotoDePromo | null {
  const pago = gasto.pago;
  if (!pago) return null;
  if (pago.promo_id) {
    return pago.tope && esPeriodo(pago.tope_periodo) ? { promo_id: pago.promo_id, tope: pago.tope, tope_periodo: pago.tope_periodo } : null;
  }
  const dia = diaDeLaSemana(gasto.fecha);
  const candidatas = promos.filter(
    (p) =>
      p.entidad === pago.entidad &&
      p.porcentaje === pago.porcentaje &&
      p.tipo === pago.tipo &&
      p.dias.includes(dia) &&
      p.vigente_desde <= gasto.fecha &&
      gasto.fecha <= p.vigente_hasta &&
      valeEnElGasto(p, gasto)
  );
  if (candidatas.length !== 1) return null;
  const [p] = candidatas;
  return p.tope && esPeriodo(p.tope_periodo) ? { promo_id: p.id, tope: p.tope, tope_periodo: p.tope_periodo } : null;
}

/** Quien pago un gasto, para los topes: en un hogar, pago_de; si no, quien lo cargo. */
function pagadorDe(g: Gasto): string {
  return g.pago_de || g.cargado_por || "";
}

/** Si un gasto cuenta para el tope de `yo` (null: sin hogar, cuentan todos). */
export function esDeLaPersona(g: Gasto, yo: string | null): boolean {
  if (!yo) return true;
  const quien = pagadorDe(g);
  return quien === "" || quien === yo;
}

/**
 * Cuanto tope le queda a `yo` en una promo en una fecha, o null si la promo
 * no tiene tope por dia, semana o mes. `excluir`: un gasto que no cuenta (el
 * que se esta editando).
 */
export function topeRestante(
  promo: PromoBancaria,
  gastos: Gasto[],
  fecha: string,
  yo: string | null,
  promos: PromoBancaria[],
  excluir?: string
): number | null {
  if (!promo.tope || !esPeriodo(promo.tope_periodo)) return null;
  const clave = periodoDe(fecha, promo.tope_periodo);
  let usado = 0;
  for (const g of gastos) {
    if (g.id === excluir || !g.pago || !esDeLaPersona(g, yo)) continue;
    const foto = fotoDelGasto(g, promos);
    if (!foto || foto.promo_id !== promo.id || periodoDe(g.fecha, foto.tope_periodo) !== clave) continue;
    usado += g.pago.ahorro;
  }
  return Math.max(0, Math.round(promo.tope - usado));
}

/**
 * Recalcula, en orden de fecha y de carga, el ahorro de los gastos con foto de
 * promo que comparten persona, promo y periodo: cada uno toma lo que el tope
 * deja despues de los anteriores. El bruto sale del total y el porcentaje
 * guardados, nunca de la promo vigente. Los gastos viejos emparejados restan
 * con su ahorro guardado y no se tocan. Devuelve la lista nueva y los ids que
 * cambiaron; con `marcarActualizado`, los cambiados llevan la hora (para sincronizar).
 */
export function reasignarTopes(
  gastos: Gasto[],
  promos: PromoBancaria[],
  marcarActualizado = false
): { gastos: Gasto[]; cambiados: string[] } {
  const ahora = marcarActualizado ? Date.now() : undefined;
  const grupos = new Map<string, { g: Gasto; foto: FotoDePromo }[]>();
  for (const g of gastos) {
    const foto = fotoDelGasto(g, promos);
    if (!foto) continue;
    const clave = `${pagadorDe(g)}|${foto.promo_id}|${periodoDe(g.fecha, foto.tope_periodo)}`;
    const grupo = grupos.get(clave);
    if (grupo) grupo.push({ g, foto });
    else grupos.set(clave, [{ g, foto }]);
  }
  const nuevos = new Map<string, Gasto>();
  for (const grupo of grupos.values()) {
    grupo.sort((a, b) => a.g.fecha.localeCompare(b.g.fecha) || a.g.creado - b.g.creado);
    let usado = 0;
    for (const { g, foto } of grupo) {
      const pago = g.pago!;
      if (!pago.promo_id) {
        usado += pago.ahorro;
        continue;
      }
      const bruto = Math.round(g.total * (pago.porcentaje / 100));
      const ahorro = Math.max(0, Math.min(bruto, foto.tope - usado));
      usado += ahorro;
      if (ahorro !== pago.ahorro) nuevos.set(g.id, { ...g, pago: { ...pago, ahorro }, ...(ahora !== undefined ? { actualizado: ahora } : {}) });
    }
  }
  if (nuevos.size === 0) return { gastos, cambiados: [] };
  return { gastos: gastos.map((g) => nuevos.get(g.id) ?? g), cambiados: [...nuevos.keys()] };
}

/** Las fechas en que se espera un reintegro de una promo para una compra. */
export function fechasDeAcreditacion(fecha: string, promo: Pick<PromoBancaria, "acreditacion_dias">): Pick<PagoDelGasto, "acredita_desde" | "acredita_hasta"> {
  const [min, max] = plazoDeReintegro(promo);
  return { acredita_desde: sumarDias(fecha, min), acredita_hasta: sumarDias(fecha, max) };
}
