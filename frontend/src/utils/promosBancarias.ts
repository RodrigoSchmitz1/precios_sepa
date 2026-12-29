/*
  Promos de bancos y billeteras (openspec promos-bancarias): que promos valen
  hoy en las cadenas de tu zona y cuanto pagas con cada una. Todo en un solo
  lugar: la portada, Mis tarjetas y "Con que pagar" leen de aca.

  Dos cifras siempre separadas, como recomienda el informe de Convi: lo que
  pagas en caja y lo que te devuelven despues. Sumarlas mentiria sobre lo que
  sale del bolsillo ese dia. El tope por dia, semana o mes se toma por lo que
  queda segun los gastos anotados (utils/topes.ts); sin ese dato, entero.
*/
import type { PromoBancaria, TotalCadenaLista } from "../types";
import { nombreCadena } from "./nombres";

export const DIAS_SEMANA = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];

const NOMBRE_DIA: Record<string, string> = {
  domingo: "domingo",
  lunes: "lunes",
  martes: "martes",
  miercoles: "miércoles",
  jueves: "jueves",
  viernes: "viernes",
  sabado: "sábado",
};

export function nombreDia(dia: string): string {
  return NOMBRE_DIA[dia] ?? dia;
}

/** El dia de la semana de una fecha AAAA-MM-DD, sin new Date("AAAA-MM-DD"). */
export function diaDeLaSemana(fecha: string, desplazamiento = 0): DiaSemana {
  const [a, m, d] = fecha.split("-").map(Number);
  return DIAS_SEMANA[new Date(Date.UTC(a, m - 1, d + desplazamiento)).getUTCDay()];
}

export type Tarjetas = { entidades: string[]; segmentos: string[] };

/** Las entidades de las promos vigentes, para elegir en Mis tarjetas. */
export function entidadesDePromos(promos: PromoBancaria[]): string[] {
  return [...new Set(promos.map((p) => p.entidad))].sort((a, b) => a.localeCompare(b, "es"));
}

export function segmentosDePromos(promos: PromoBancaria[]): string[] {
  return [...new Set(promos.map((p) => p.segmento).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Las promos de un dia en las cadenas de la zona (nombres de SEPA, como
 * zona.cadenas). Con tarjetas marcadas y `soloMias`, solo las de esas entidades.
 * Ordenadas de mayor a menor porcentaje.
 */
export function promosDelDia(
  promos: PromoBancaria[],
  dia: DiaSemana,
  cadenasZona: string[] | null,
  tarjetas: Tarjetas | null,
  soloMias = true
): PromoBancaria[] {
  const enZona = cadenasZona ? new Set(cadenasZona) : null;
  const mias = tarjetas && tarjetas.entidades.length > 0 && soloMias ? new Set(tarjetas.entidades) : null;
  return promos
    .filter((p) => p.dias.includes(dia))
    .filter((p) => !enZona || p.cadenas.some((c) => enZona.has(c)))
    .filter((p) => !mias || mias.has(p.entidad))
    .sort((a, b) => b.porcentaje - a.porcentaje || a.entidad.localeCompare(b.entidad, "es"));
}

/** El proximo dia (desde mañana, hasta una semana) con alguna promo, o null. */
export function proximoDiaConPromos(
  promos: PromoBancaria[],
  hoy: string,
  cadenasZona: string[] | null,
  tarjetas: Tarjetas | null
): { dia: DiaSemana; enDias: number } | null {
  for (let i = 1; i <= 7; i++) {
    const dia = diaDeLaSemana(hoy, i);
    const [a, m, d] = hoy.split("-").map(Number);
    const fecha = new Date(Date.UTC(a, m - 1, d + i)).toISOString().slice(0, 10);
    if (promosDelDia(promos.filter((p) => fecha <= p.vigente_hasta), dia, cadenasZona, tarjetas).length > 0) return { dia, enDias: i };
  }
  return null;
}

export type Pago =
  | {
      estado: "ok";
      pagaEnCaja: number;
      teDevuelven: number;
      ahorro: number;
      topeAplicado: boolean;
      /** Lo que quedaba del tope del periodo antes de esta compra, si se sabe
       *  (openspec tope-restante-y-reintegro-esperado). */
      quedaDeTope?: number;
    }
  | { estado: "a-confirmar"; motivo: string }
  | { estado: "falta-minimo"; minimo: number; falta: number }
  | { estado: "tope-usado"; periodo: "dia" | "semana" | "mes" };

/**
 * Cuanto queda del tope de una promo para el usuario, calculado con sus
 * gastos (utils/topes.ts); null si la promo no tiene tope por periodo.
 */
export type TopeRestanteDe = (promo: PromoBancaria) => number | null;

/**
 * Cuanto se paga con una promo sobre un total a precio de lista. Con
 * `topeRestante`, un tope por dia, semana o mes se toma por lo que queda y no
 * entero.
 */
export function pagoConPromo(total: number, promo: PromoBancaria, tarjetas: Tarjetas | null, topeRestante?: TopeRestanteDe): Pago {
  if (promo.rubros && promo.rubros.length > 0) return { estado: "a-confirmar", motivo: "solo algunos rubros" };
  if (promo.segmento && !(tarjetas?.segmentos ?? []).includes(promo.segmento)) {
    return { estado: "a-confirmar", motivo: `solo ${promo.segmento}` };
  }
  if (promo.compra_minima && total < promo.compra_minima) {
    return { estado: "falta-minimo", minimo: promo.compra_minima, falta: Math.ceil(promo.compra_minima - total) };
  }
  const queda = topeRestante ? topeRestante(promo) : null;
  const periodo = promo.tope_periodo;
  if (queda !== null && queda <= 0 && (periodo === "dia" || periodo === "semana" || periodo === "mes")) {
    return { estado: "tope-usado", periodo };
  }
  const tope = queda ?? promo.tope;
  const bruto = Math.round(total * (promo.porcentaje / 100));
  const ahorro = tope ? Math.min(bruto, tope) : bruto;
  const topeAplicado = !!tope && bruto > tope;
  const extra = queda !== null ? { quedaDeTope: queda } : {};
  return promo.tipo === "descuento"
    ? { estado: "ok", pagaEnCaja: Math.round(total - ahorro), teDevuelven: 0, ahorro, topeAplicado, ...extra }
    : { estado: "ok", pagaEnCaja: Math.round(total), teDevuelven: ahorro, ahorro, topeAplicado, ...extra };
}

export type OpcionDePago = { promo: PromoBancaria; pago: Pago };

/**
 * Para una cadena: la promo calculable con mas ahorro y, aparte, las que
 * quedan a confirmar o no llegan al minimo. Solo canal sucursal o ambos (los
 * precios de la lista son de sucursal), salvo `conOnline`.
 */
export function opcionesDeCadena(
  total: number,
  cadena: string,
  promosDeHoy: PromoBancaria[],
  tarjetas: Tarjetas | null,
  conOnline = false,
  topeRestante?: TopeRestanteDe
): { mejor: OpcionDePago | null; otras: OpcionDePago[] } {
  const deCadena = promosDeHoy.filter((p) => p.cadenas.includes(cadena) && (conOnline || p.canal !== "online"));
  const opciones = deCadena.map((promo) => ({ promo, pago: pagoConPromo(total, promo, tarjetas, topeRestante) }));
  const calculables = opciones.filter((o) => o.pago.estado === "ok") as (OpcionDePago & { pago: Extract<Pago, { estado: "ok" }> })[];
  const mejor = calculables.sort((a, b) => b.pago.ahorro - a.pago.ahorro)[0] ?? null;
  return { mejor, otras: opciones.filter((o) => o !== mejor) };
}

/** "Reintegro · sucursal · tope $ 20.000 por mes", en una linea. */
export function condicionesDePromo(promo: PromoBancaria, formatear: (n: number) => string): string {
  const partes = [
    promo.tipo === "reintegro" ? "Reintegro" : "En caja",
    promo.canal === "ambos" ? "sucursal y online" : promo.canal === "sucursal" ? "solo sucursal" : "solo online",
  ];
  if (promo.tope) {
    const periodo = { compra: "por compra", dia: "por día", semana: "por semana", mes: "por mes" }[promo.tope_periodo ?? "compra"];
    partes.push(`tope ${formatear(promo.tope)} ${periodo}`);
  } else partes.push("sin tope");
  if (promo.compra_minima) partes.push(`desde ${formatear(promo.compra_minima)}`);
  if (promo.segmento) partes.push(`solo ${promo.segmento}`);
  if (promo.rubros && promo.rubros.length > 0) partes.push("algunos rubros");
  return partes.join(" · ");
}

/** Plazo de un reintegro sin dato en sus bases (openspec tope-restante-y-reintegro-esperado). */
export const PLAZO_REINTEGRO_GENERICO: [number, number] = [10, 30];

/** Dias (minimo, maximo) en que llega el reintegro de una promo. */
export function plazoDeReintegro(promo: Pick<PromoBancaria, "acreditacion_dias">): [number, number] {
  return promo.acreditacion_dias ?? PLAZO_REINTEGRO_GENERICO;
}

/** "10 a 30 días" o "7 días". */
export function textoPlazo(promo: Pick<PromoBancaria, "acreditacion_dias">): string {
  const [min, max] = plazoDeReintegro(promo);
  return min === max ? `${min} ${min === 1 ? "día" : "días"}` : `${min} a ${max} días`;
}

/**
 * "te quedan $ 2.000 de tope esta semana", cuando el tope del periodo ya se
 * uso en parte; null si no hace falta aclarar.
 */
export function textoTopeRestante(promo: PromoBancaria, pago: PagoOk, formatear: (n: number) => string): string | null {
  const periodo = promo.tope_periodo;
  if (pago.quedaDeTope === undefined || !promo.tope || pago.quedaDeTope >= promo.tope) return null;
  if (periodo !== "dia" && periodo !== "semana" && periodo !== "mes") return null;
  const cuando = { dia: "hoy", semana: "esta semana", mes: "este mes" }[periodo];
  return `te quedan ${formatear(pago.quedaDeTope)} de tope ${cuando}`;
}

/** "tope de esta semana usado". */
export function textoTopeUsado(periodo: "dia" | "semana" | "mes"): string {
  return { dia: "tope de hoy usado", semana: "tope de esta semana usado", mes: "tope de este mes usado" }[periodo];
}

/** "27/11", para "revisada el 27/11", sin new Date("AAAA-MM-DD"). */
export function fechaCorta(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(d)}/${Number(m)}`;
}

/* ---------------------------------------------------------------------------
   Con tu tarjeta (openspec diseno-v2): una sola regla para la portada, Mi
   compra y Mis gastos. El costo final (lo que pagas en caja menos lo que te
   devuelven) sirve SOLO para ordenar las opciones: en pantalla el reintegro se
   sigue mostrando aparte.
--------------------------------------------------------------------------- */

/** Las promos con las cadenas escritas como en pantalla (como los totales de la lista). */
export function conCadenasDePantalla(promos: PromoBancaria[]): PromoBancaria[] {
  return promos.map((p) => ({ ...p, cadenas: p.cadenas.map(nombreCadena) }));
}

type PagoOk = Extract<Pago, { estado: "ok" }>;

export function costoFinal(pago: PagoOk): number {
  return pago.pagaEnCaja - pago.teDevuelven;
}

export type OpcionCadena = {
  cadena: TotalCadenaLista;
  promo: PromoBancaria | null;
  pago: PagoOk | null;
  final: number;
  /** Sin promo calculable porque el tope del periodo ya se uso (tope-restante-y-reintegro-esperado). */
  topeUsado?: { promo: PromoBancaria; periodo: "dia" | "semana" | "mes" };
};

/**
 * Cada cadena con la lista completa, con su mejor promo del dia (las promos ya
 * filtradas por dia, zona y tarjetas, con nombres de pantalla), ordenadas por
 * costo final.
 */
export function opcionesDelDia(
  completas: TotalCadenaLista[],
  promosDeHoy: PromoBancaria[],
  tarjetas: Tarjetas | null,
  topeRestante?: TopeRestanteDe
): OpcionCadena[] {
  return completas
    .map((cadena) => {
      const { mejor, otras } = opcionesDeCadena(cadena.total, cadena.cadena, promosDeHoy, tarjetas, false, topeRestante);
      const pago = mejor && mejor.pago.estado === "ok" ? (mejor.pago as PagoOk) : null;
      const usado = !pago ? otras.find((o) => o.pago.estado === "tope-usado") : undefined;
      const topeUsado = usado && usado.pago.estado === "tope-usado" ? { promo: usado.promo, periodo: usado.pago.periodo } : undefined;
      return { cadena, promo: pago ? mejor!.promo : null, pago, final: pago ? costoFinal(pago) : cadena.total, ...(topeUsado ? { topeUsado } : {}) };
    })
    .sort((a, b) => a.final - b.final || a.cadena.total - b.cadena.total);
}

export type CifraConTarjeta = {
  /** La opcion mas barata, con la promo de tus tarjetas si hay. */
  mejor: OpcionCadena;
  /** La cadena mas barata sin ninguna promo bancaria. */
  sinPromo: TotalCadenaLista;
  /** La mejor opcion usa una promo de tus tarjetas. */
  conTarjeta: boolean;
};

/**
 * La cifra de Mi compra con tus tarjetas. Sin tarjetas marcadas no se aplica
 * ninguna promo: queda la cadena mas barata, como cifraDeLista.
 */
export function cifraConTarjeta(
  completas: TotalCadenaLista[],
  promosDeHoy: PromoBancaria[],
  tarjetas: Tarjetas | null,
  topeRestante?: TopeRestanteDe
): CifraConTarjeta | null {
  if (completas.length === 0) return null;
  const sinPromo = [...completas].sort((a, b) => a.total - b.total || a.cadena.localeCompare(b.cadena))[0];
  const conTarjetas = !!tarjetas && tarjetas.entidades.length > 0;
  const mias = conTarjetas ? promosDeHoy.filter((p) => tarjetas!.entidades.includes(p.entidad)) : [];
  const [mejor] = opcionesDelDia(completas, mias, tarjetas, topeRestante);
  return { mejor, sinPromo, conTarjeta: !!mejor.pago };
}

/** El dia de la semana en que una cadena sale mas barata con tus tarjetas, o null. */
export function mejorDiaDeCadena(
  total: number,
  cadena: string,
  promos: PromoBancaria[],
  tarjetas: Tarjetas | null
): { dia: DiaSemana; promo: PromoBancaria; pago: PagoOk } | null {
  if (!tarjetas || tarjetas.entidades.length === 0) return null;
  let mejor: { dia: DiaSemana; promo: PromoBancaria; pago: PagoOk } | null = null;
  for (const dia of DIAS_SEMANA) {
    const delDia = promos.filter((p) => p.dias.includes(dia) && tarjetas.entidades.includes(p.entidad));
    const { mejor: opcion } = opcionesDeCadena(total, cadena, delDia, tarjetas);
    if (opcion && opcion.pago.estado === "ok" && (!mejor || opcion.pago.ahorro > mejor.pago.ahorro)) {
      mejor = { dia, promo: opcion.promo, pago: opcion.pago as PagoOk };
    }
  }
  return mejor;
}
