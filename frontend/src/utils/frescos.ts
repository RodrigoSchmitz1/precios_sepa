/*
  Frutas y verduras (openspec frutas-y-verduras): las cuentas de la pagina. Los
  valores salen del USDA y no hay precios: las cadenas no autorizaron leerlos.
*/
import type { AlimentoFresco } from "../types";

/** Las kcal de una unidad tipica (la primera), o null si no tiene. */
export function kcalDeUnidad(alimento: AlimentoFresco): { nombre: string; kcal: number } | null {
  const unidad = alimento.crudo.unidades?.[0];
  return unidad ? { nombre: unidad.nombre, kcal: Math.round((alimento.crudo.kcal * unidad.gramos) / 100) } : null;
}

/**
 * Cuanto pesa una unidad con lo que se tira (cascara, carozo, chala): los gramos
 * comestibles divididos por la parte que se come. null si no se sabe el
 * desperdicio: no se inventa.
 */
export function gramosConDesperdicio(gramosComestibles: number, desperdicio?: { porcentaje: number }): number | null {
  if (!desperdicio || desperdicio.porcentaje < 0 || desperdicio.porcentaje >= 100) return null;
  return Math.round(gramosComestibles / (1 - desperdicio.porcentaje / 100));
}

/**
 * El alimento del grupo con mas fibra cada 100 g crudos. Se mide cada 100 g y no
 * por unidad, porque por unidad gana el repollo entero, que nadie come de una vez.
 */
export function conMasFibra(alimentos: AlimentoFresco[], grupo: AlimentoFresco["grupo"]): AlimentoFresco | null {
  let mejor: AlimentoFresco | null = null;
  for (const a of alimentos) {
    if (a.grupo !== grupo || a.crudo.fibra === undefined) continue;
    if (!mejor || a.crudo.fibra > (mejor.crudo.fibra ?? 0)) mejor = a;
  }
  return mejor;
}

/** "Se tira el 36%: cascara". */
export function fraseDeDesperdicio(desperdicio: { porcentaje: number; que: string }): string {
  return `Se tira el ${Math.round(desperdicio.porcentaje)}%: ${desperdicio.que}`;
}
