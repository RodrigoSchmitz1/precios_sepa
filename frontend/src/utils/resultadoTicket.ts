/* La pantalla del resultado del ticket (openspec resultado-del-ticket). */
import type { Gasto } from "../types";
import { esCadenaDelTicket } from "./comparacionTicket";
import { nombreCadena } from "./nombres";

/** La lectura animada: nunca mas de 2 segundos, tenga las lineas que tenga. */
export const LINEAS_ANIMADAS = 14;
const PASO_MS = 90;
const REPARTO_MS = 1400;
const CIERRE_MS = 600;
export const MAXIMO_LECTURA_MS = REPARTO_MS + CIERRE_MS;
/** Cuanto se espera la comparacion con la zona antes de mostrar la cifra igual. */
export const ESPERA_COMPARACION_MS = 3000;

export function pasoDeLectura(lineas: number): number {
  return Math.min(PASO_MS, REPARTO_MS / Math.max(1, Math.min(lineas, LINEAS_ANIMADAS)));
}

export function duracionDeLectura(lineas: number): number {
  return Math.min(lineas, LINEAS_ANIMADAS) * pasoDeLectura(lineas) + CIERRE_MS;
}

export type FilaDelGrafico = {
  cadena: string;
  total: number;
  tono: "cara" | "ticket" | "barata";
  /** Largo de la barra, desde cero: total sobre el total mas alto. */
  largo: number;
};

/** La mas cara de la zona, lo que figura en el ticket y la mas barata; la cadena del ticket va una sola vez. */
export function filasDelGrafico(gasto: Gasto): FilaDelGrafico[] {
  const { comparacion } = gasto;
  if (!comparacion) return [];
  const { cara, barata, pagado } = comparacion;
  const filas: Omit<FilaDelGrafico, "largo">[] = [];
  if (!esCadenaDelTicket(gasto, cara.cadena)) filas.push({ cadena: nombreCadena(cara.cadena), total: cara.total, tono: "cara" });
  filas.push({ cadena: nombreCadena(gasto.cadenas_sepa[0] ?? gasto.cadena), total: pagado, tono: "ticket" });
  if (!esCadenaDelTicket(gasto, barata.cadena)) filas.push({ cadena: nombreCadena(barata.cadena), total: barata.total, tono: "barata" });
  const maximo = Math.max(...filas.map((f) => f.total));
  return filas.map((f) => ({ ...f, largo: maximo > 0 ? f.total / maximo : 0 }));
}
