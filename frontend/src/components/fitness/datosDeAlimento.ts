import type { AlimentoFresco, Corte, TablaNutricional } from "../../types";
import type { ProductoPropio } from "../../utils/comidasGuardadas";
import { kcalDeUnidad } from "../../utils/frescos";

/*
  Un alimento de cualquier base, con la forma que necesita la ficha y el
  buscador de Alimentos (openspec seccion-fitness). Los cortes, las frutas,
  las verduras y los platos vienen del USDA; los propios los cargo la persona.
*/

export type Origen = "corte" | "fresco" | "propio";

export type Alimento = {
  /** La clave de la base; en un propio, su id. */
  clave: string;
  origen: Origen;
  nombre: string;
  grupo: string;
  nota?: string;
  desperdicio?: { porcentaje: number; que: string };
  crudo: TablaNutricional & { unidades?: { nombre: string; gramos: number }[] };
  cocido?: TablaNutricional & { como: string };
  fuente: string;
};

const FUENTE_USDA = "USDA FoodData Central (dominio público)";

export function deCorte(c: Corte): Alimento {
  return { clave: c.clave, origen: "corte", nombre: c.nombre, grupo: c.grupo, nota: c.nota, crudo: c.crudo, cocido: c.cocido, fuente: FUENTE_USDA };
}

export function deFresco(a: AlimentoFresco): Alimento {
  return {
    clave: a.clave,
    origen: "fresco",
    nombre: a.nombre,
    grupo: a.grupo,
    nota: a.nota,
    desperdicio: a.desperdicio,
    crudo: a.crudo,
    cocido: a.cocido,
    fuente: FUENTE_USDA,
  };
}

export function dePropio(p: ProductoPropio): Alimento {
  return { clave: p.id, origen: "propio", nombre: p.nombre, grupo: "Tus productos", crudo: p.tabla, fuente: "Cargado por vos" };
}

/** Lo que se dice abajo del nombre en una lista: la unidad tipica o las kcal cada 100 g. */
export function resumenDeAlimento(a: Alimento): string {
  const unidad = a.origen === "fresco" && a.grupo !== "Platos" ? kcalDeUnidad({ crudo: a.crudo } as AlimentoFresco) : null;
  if (unidad) return `${unidad.nombre.replace(/^1\s+/, "una ")}: ${unidad.kcal} kcal`;
  return `${Math.round(a.crudo.kcal)} kcal cada 100 g`;
}
