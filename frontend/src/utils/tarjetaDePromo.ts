/*
  Lo que la pantalla Tarjetas sabe decir de la tarjeta que esta al frente
  (openspec gastos-y-tarjetas-con-estilo-nuevo): su banco, cuando cierra, en que
  mes se paga lo de hoy, que mes mirar primero y la promo del super de ese banco.
*/
import type { PromoBancaria } from "../types";
import { diaDeLaSemana, type DiaSemana, type Tarjetas } from "./promosBancarias";
import { diasDelMes, primeraCuotaSegunCierre, sumarMeses } from "./tarjetaCredito";

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Redes de pago: "Visa Galicia" no es una tarjeta del banco "Visa". */
const REDES = new Set(["visa", "mastercard", "amex", "american express", "cabal"]);

/**
 * El banco de las promos que coincide con el nombre que la persona le puso a la
 * tarjeta, o null. Solo se propone: cuenta si la persona guarda.
 */
export function proponerEntidad(nombre: string, entidades: string[]): string | null {
  const palabras = ` ${normalizar(nombre)} `;
  const candidatas = entidades
    .map((entidad) => ({
      entidad,
      base: normalizar(entidad).replace(/\(.*?\)/g, "").replace(/\bbanco\b/g, "").replace(/\s+/g, " ").trim(),
      credito: normalizar(entidad).includes("credito"),
    }))
    .filter((c) => c.base && !REDES.has(c.base) && palabras.includes(` ${c.base} `))
    .sort((a, b) => b.base.length - a.base.length || Number(b.credito) - Number(a.credito) || a.entidad.localeCompare(b.entidad, "es"));
  return candidatas[0]?.entidad ?? null;
}

const fechaDe = (mes: string, dia: number) =>
  `${mes}-${String(Math.min(dia, diasDelMes(Number(mes.slice(0, 4)), Number(mes.slice(5, 7))))).padStart(2, "0")}`;

const enUTC = (fecha: string) => Date.UTC(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, Number(fecha.slice(8, 10)));

export type CierreDeHoy = {
  /** La fecha del proximo cierre, "AAAA-MM-DD"; hoy si cierra hoy. */
  cierra: string;
  enDias: number;
  /** "AAAA-MM": en que mes se paga (la primera cuota de) lo que se compre hoy. */
  paga: string;
};

/** Cuando cierra la tarjeta y cuando se paga lo de hoy, segun el cierre cargado. */
export function cierreDeHoy(hoy: string, cierre: number): CierreDeHoy {
  const esteMes = fechaDe(hoy.slice(0, 7), cierre);
  const cierra = hoy <= esteMes ? esteMes : fechaDe(sumarMeses(hoy.slice(0, 7), 1), cierre);
  return { cierra, enDias: Math.round((enUTC(cierra) - enUTC(hoy)) / 86_400_000), paga: primeraCuotaSegunCierre(hoy, cierre) };
}

/**
 * El mes que se mira de entrada: el primero con algo por pagar desde el actual,
 * o desde el siguiente si la tarjeta tiene vencimiento y el de este mes paso.
 */
export function mesDeEntrada(hoy: string, vence: number | undefined, mesesConPagos: string[]): string {
  const actual = hoy.slice(0, 7);
  const desde = vence && hoy > fechaDe(actual, vence) ? sumarMeses(actual, 1) : actual;
  return mesesConPagos.find((m) => m >= desde) ?? mesesConPagos.at(-1) ?? desde;
}

export type PromoDeLaTarjeta = {
  promo: PromoBancaria;
  /** 0: hoy. */
  enDias: number;
  dia: DiaSemana;
  /** Las cadenas de la promo que estan en la zona, como las nombra SEPA. */
  cadenas: string[];
};

/**
 * La mejor promo de credito de un banco en las cadenas de la zona: la de hoy o la
 * del proximo dia. Primero las que la persona puede usar segun Mis tarjetas; las
 * de un plan que no marco, solo si no hay otra.
 */
export function promoDeLaTarjeta(
  promos: PromoBancaria[],
  entidad: string,
  cadenasZona: string[],
  tarjetas: Tarjetas,
  hoy: string,
): PromoDeLaTarjeta | null {
  const zona = new Set(cadenasZona);
  const deCredito = promos.filter((p) => p.entidad === entidad && p.medio === "credito" && p.canal !== "online" && p.cadenas.some((c) => zona.has(c)));
  const puede = (p: PromoBancaria) => !p.segmento || tarjetas.segmentos.includes(p.segmento);
  for (const candidatas of [deCredito.filter(puede), deCredito]) {
    for (let enDias = 0; enDias < 7; enDias++) {
      const fecha = new Date(enUTC(hoy) + enDias * 86_400_000).toISOString().slice(0, 10);
      const dia = diaDeLaSemana(hoy, enDias);
      const [promo] = candidatas
        .filter((p) => p.dias.includes(dia) && p.vigente_desde <= fecha && fecha <= p.vigente_hasta)
        .sort((a, b) => b.porcentaje - a.porcentaje || (b.tope ?? Infinity) - (a.tope ?? Infinity));
      if (promo) return { promo, enDias, dia, cadenas: promo.cadenas.filter((c) => zona.has(c)) };
    }
  }
  return null;
}
