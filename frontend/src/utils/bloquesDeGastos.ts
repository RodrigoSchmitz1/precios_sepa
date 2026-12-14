/*
  Los bloques de Mis gastos (openspec gastos-y-tarjeta-con-otra-cara): en que
  orden van y cuando tiene datos cada uno. Los que no tienen se pliegan en una
  linea despues de Movimientos. El orden de la spec vive solo aca.
*/
import type { Gasto } from "../types";
import { CATEGORIA_SIN_DETALLE } from "./gastos";
import { reintegrosDelMes } from "./reintegros";
import type { ProductoDelMes, ResumenMes } from "./resumenGastos";
import { MINIMO_PRODUCTOS_INFLACION, type TuInflacion } from "./tuInflacion";

export const ORDEN_DE_BLOQUES = ["devolver", "rubros", "ahorro", "masCompraste", "inflacion"] as const;
export type Bloque = (typeof ORDEN_DE_BLOQUES)[number];

export const tieneReintegros = (gastos: Gasto[], hoy: string) => reintegrosDelMes(gastos, hoy).filas.length > 0;

/** Hay algo que repartir: algun rubro conocido, o mas de un super. */
export const tieneEnQueGastaste = (resumen: ResumenMes) =>
  resumen.porCategoria.some((f) => f.nombre !== CATEGORIA_SIN_DETALLE) || resumen.porSuper.length > 1;

export const tieneAhorro = (total: number, podias: number | null) => total > 0 || (podias ?? 0) >= 1;

export const tieneProductos = (productos: ProductoDelMes[]) => productos.length > 0;

export const tieneInflacion = (inflacion: TuInflacion) => inflacion.estado === "ok";

/** Que le falta a "Tu inflacion", en una linea. */
export function faltaParaTuInflacion(inflacion: TuInflacion): string {
  if (inflacion.comunes === 0) return "Faltan tickets de dos meses";
  const faltan = MINIMO_PRODUCTOS_INFLACION - inflacion.comunes;
  return faltan === 1 ? "Falta 1 producto repetido" : `Faltan ${faltan} productos repetidos`;
}
