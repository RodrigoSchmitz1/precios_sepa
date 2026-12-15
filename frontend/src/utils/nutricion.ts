import type { AlternativaNutricional, Nutriente, TablaNutricional } from "../types";
import { formatearPesos } from "./formato";

/* Los textos de precio y nutricion (openspec nutricion-por-peso). Las reglas y
   sus umbrales estan en api/nutricion.py: aca solo se escribe lo que llega. */

export const NUTRIENTES: Record<Nutriente, { opcion: string; titular: string; cada: string; trae: string }> = {
  proteina: { opcion: "Proteína barata", titular: "La proteína más barata", cada: "cada 10 g", trae: "g de proteína" },
  proteina_liviana: { opcion: "Proteína liviana", titular: "La proteína más liviana", cada: "", trae: "g de proteína cada 100 kcal" },
  fibra: { opcion: "Fibra barata", titular: "La fibra más barata", cada: "cada 10 g", trae: "g de fibra" },
};

export function formatearValor(valor: number): string {
  return valor.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

/** "$ 412 cada 10 g". */
export function precioDelNutriente(precio: number, nutriente: Exclude<Nutriente, "proteina_liviana">): string {
  return `${formatearPesos(precio)} ${NUTRIENTES[nutriente].cada}`;
}

/** "cada 100 ml" para los liquidos, "cada 100 g" para el resto. */
export function cada100(unidad: string | null | undefined): string {
  if (unidad === "cc") return "cada 100 ml";
  return unidad === "g" ? "cada 100 g" : "cada 100 g o 100 ml";
}

const FILAS: [keyof TablaNutricional, string, string][] = [
  ["kcal", "Calorías", "kcal"],
  ["proteinas", "Proteínas", "g"],
  ["hidratos", "Hidratos de carbono", "g"],
  ["azucares", "Azúcares", "g"],
  ["grasas", "Grasas", "g"],
  ["saturadas", "Grasas saturadas", "g"],
  ["fibra", "Fibra", "g"],
  ["sodio", "Sodio", "mg"],
];

/** Solo lo que la tabla trae: lo que falta no se inventa ni va en cero. */
export function filasDeTabla(tabla: TablaNutricional): { nombre: string; valor: string }[] {
  return FILAS.flatMap(([campo, nombre, unidad]) => {
    const valor = tabla[campo];
    return valor === undefined ? [] : [{ nombre, valor: `${formatearValor(valor)} ${unidad}` }];
  });
}

/** "el doble de proteína", "la mitad de azúcar", "un 40% más de proteína".
 *  Compara numeros: nunca dice que un producto es mejor o mas sano. */
export function compararValores(tipo: "proteina" | "azucar", valor: number, actual: number): string {
  if (tipo === "proteina") {
    if (actual <= 0) return `${formatearValor(valor)} g de proteína contra 0 g`;
    const veces = valor / actual;
    if (veces >= 3.05) return "más del triple de proteína";
    if (veces >= 2.95) return "el triple de proteína";
    if (veces > 2.05) return "más del doble de proteína";
    if (veces >= 1.95) return "el doble de proteína";
    return `un ${Math.round((veces - 1) * 100)}% más de proteína`;
  }
  if (valor <= 0) return "0 g de azúcar";
  const parte = valor / actual;
  if (parte < 0.475) return "menos de la mitad de azúcar";
  if (parte <= 0.525) return "la mitad de azúcar";
  return `un ${Math.round((1 - parte) * 100)}% menos de azúcar`;
}

// Hasta esta diferencia por kilo se dice "el mismo precio".
const CASI_EL_MISMO_PRECIO = 0.9;

/** "Por el mismo precio por kilo" o "Más barato por litro". La alternativa nunca
 *  cuesta mas: la API ya la filtro. */
export function entradaAlternativa(a: AlternativaNutricional, precioPorKilo: number): string {
  const medida = a.unidad_normalizada === "cc" ? "litro" : "kilo";
  return a.precio_por_kilo < precioPorKilo * CASI_EL_MISMO_PRECIO
    ? `Más barato por ${medida}`
    : `Por el mismo precio por ${medida}`;
}
