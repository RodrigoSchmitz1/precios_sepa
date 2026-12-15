/*
  Las cuentas de Mis comidas (openspec registro-de-comidas). La validacion de
  una tabla es la de la API (api/nutricion.py, tabla_valida): los umbrales
  llegan de /nutricion/cortes y comidas.test.ts corre los mismos casos que el
  test de Python.
*/
import type { TablaNutricional, UmbralesTabla } from "../types";
import { formatearNumero } from "./formato";
import { formatearValor } from "./nutricion";

/** Lo que se puede anotar de una vez. */
export const GRAMOS_MINIMOS = 1;
export const GRAMOS_MAXIMOS = 2000;
export const MOTIVO_GRAMOS = `Los gramos van de ${GRAMOS_MINIMOS} a ${GRAMOS_MAXIMOS}.`;

export type Valores = { kcal: number; proteinas: number; hidratos: number; grasas: number };

/** Un entero de 1 a 2000, o null. */
export function leerGramos(texto: string): number | null {
  if (!/^\d+$/.test(texto.trim())) return null;
  const gramos = Number(texto);
  return gramos >= GRAMOS_MINIMOS && gramos <= GRAMOS_MAXIMOS ? gramos : null;
}

/** "3,5" o "3.5" -> 3.5. null si esta vacio o no es un numero. */
export function leerDecimal(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(limpio) ? Number(limpio) : null;
}

export function valoresPorGramos(tabla100: TablaNutricional, gramos: number): Valores {
  const de = (valor: number | undefined) => ((valor ?? 0) * gramos) / 100;
  return { kcal: de(tabla100.kcal), proteinas: de(tabla100.proteinas), hidratos: de(tabla100.hidratos), grasas: de(tabla100.grasas) };
}

/** La tabla por porcion del envase, llevada a cada 100 g. */
export function aCada100(porcion: TablaNutricional, gramosPorcion: number): TablaNutricional {
  return Object.fromEntries(
    Object.entries(porcion).map(([campo, valor]) => [campo, Math.round(((valor as number) * 10000) / gramosPorcion) / 100]),
  ) as TablaNutricional;
}

/** El maximo del rango de la fibra, igual que nutricion.KCAL_POR_GRAMO_DE_FIBRA en la API. */
const KCAL_POR_GRAMO_DE_FIBRA = 2;
const EN_GRAMOS = ["proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra"] as const;

/** Por que no se acepta la tabla cada 100 g, o null si cierra. */
export function validarTabla(tabla: Partial<TablaNutricional>, umbrales: UmbralesTabla): string | null {
  const { kcal, proteinas, hidratos, grasas } = tabla;
  if (kcal === undefined || proteinas === undefined) return "Faltan las calorías o las proteínas.";
  const gramos = EN_GRAMOS.flatMap((n) => tabla[n] ?? []);
  if (tabla.sodio !== undefined) gramos.push(tabla.sodio / 1000);
  if (kcal < 0 || gramos.some((g) => g < 0 || g > umbrales.maximo_gramos)) return "Hay un valor negativo o de más de 100 g cada 100 g.";
  if (proteinas + (hidratos ?? 0) + (grasas ?? 0) > umbrales.maximo_suma_macros) {
    return "Las proteínas, los hidratos y las grasas suman más que el alimento.";
  }
  if (hidratos !== undefined && grasas !== undefined) {
    const sinFibra = 4 * proteinas + 4 * hidratos + 9 * grasas;
    const conFibra = sinFibra + KCAL_POR_GRAMO_DE_FIBRA * Math.max(tabla.fibra ?? 0, 0);
    // Entre las dos cuentas esta bien; afuera se mide contra la mas cercana.
    const esperadas = Math.min(Math.max(kcal, sinFibra), conFibra);
    const diferencia = Math.abs(kcal - esperadas);
    if (diferencia > umbrales.tolerancia_kcal && diferencia > umbrales.tolerancia_kcal_pct * esperadas) {
      return "Las calorías no cierran con las proteínas, los hidratos y las grasas.";
    }
  }
  return null;
}

export function totalDelDia(anotaciones: { por100: TablaNutricional; gramos: number }[]): Valores {
  const total: Valores = { kcal: 0, proteinas: 0, hidratos: 0, grasas: 0 };
  for (const a of anotaciones) {
    const valores = valoresPorGramos(a.por100, a.gramos);
    for (const campo of Object.keys(total) as (keyof Valores)[]) total[campo] += valores[campo];
  }
  return total;
}

/** Las calorias en enteros. */
export function formatearKcal(kcal: number): string {
  return formatearNumero(Math.round(kcal));
}

export type Metas = { kcal?: number; proteinas?: number };

/** Una frase por cada meta puesta. Sin metas, ninguna: la pagina no recomienda. */
export function frasesDeMeta(total: Valores, metas: Metas): string[] {
  const frase = (meta: number, llevas: number, unidad: string, de: string) => {
    const falta = Math.round((meta - llevas) * 10) / 10;
    if (falta > 0) return `Te faltan ${formatearValor(falta)} ${unidad}`;
    if (falta < 0) return `Te pasaste ${formatearValor(-falta)} ${unidad}`;
    return `Llegaste a tu meta de ${de}`;
  };
  return [
    ...(metas.proteinas ? [frase(metas.proteinas, total.proteinas, "g de proteína", "proteína")] : []),
    ...(metas.kcal ? [frase(metas.kcal, Math.round(total.kcal), "kcal", "calorías")] : []),
  ];
}

/** De donde sale un valor, para mostrarlo junto a cada alimento. */
export function fuenteDe(origen: "corte" | "fresco" | "sepa" | "propio" | "usuarios", personas = 1): string {
  if (origen === "corte" || origen === "fresco") return "Valor de referencia del USDA";
  if (origen === "sepa") return "Tabla de Open Food Facts";
  if (origen === "propio") return "Cargado por vos";
  return personas > 1 ? `Cargada por usuarios, coinciden ${personas} personas` : "Cargada por usuarios, sin confirmar";
}

/* Anotar por unidad (openspec frutas-y-verduras): "2 bananas medianas". */

/** De media unidad a veinte, en pasos de media. */
export const CANTIDADES = Array.from({ length: 40 }, (_, i) => (i + 1) / 2);

/** 0,5 -> "½", 1,5 -> "1½", 2 -> "2". */
export function formatearCantidad(cantidad: number): string {
  const entero = Math.floor(cantidad);
  const media = cantidad - entero === 0.5;
  return `${entero > 0 || !media ? entero : ""}${media ? "½" : ""}`;
}

/** Los gramos que resultan, redondeados al gramo. */
export function gramosDeUnidades(unidad: { gramos: number }, cantidad: number): number {
  return Math.round(unidad.gramos * cantidad);
}

function pluralDe(palabra: string): string {
  if (/y$/.test(palabra)) return palabra; // cherry
  if (/ón$/.test(palabra)) return `${palabra.slice(0, -2)}ones`;
  if (/z$/.test(palabra)) return `${palabra.slice(0, -1)}ces`;
  return /[aeiouáéíóú]$/.test(palabra) ? `${palabra}s` : `${palabra}es`;
}

const ADJETIVOS = ["mediana", "mediano", "chica", "chico", "grande", "cherry"];

/**
 * Lo que se anoto, dicho como se dice: "2 bananas medianas", "½ palta".
 * `unidad` es el nombre del USDA ("1 mediana", "1 palta", "1 hoja grande").
 */
export function describirPorcion(alimento: string, unidad: string, cantidad: number): string {
  const resto = unidad.replace(/^1\s+/, "").trim();
  const sustantivo = alimento.replace(/\s*\(.*\)\s*$/, "").toLowerCase();
  const adjetivo = ADJETIVOS.includes(resto.split(" ")[0]);
  const dicho = adjetivo ? `${sustantivo} ${resto}` : resto;
  const plural = cantidad > 1;
  return `${formatearCantidad(cantidad)} ${plural ? dicho.split(" ").map(pluralDe).join(" ") : dicho}`;
}
