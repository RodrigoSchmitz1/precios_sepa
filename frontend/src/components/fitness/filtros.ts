import { normalizar } from "../../utils/texto";

/* Los filtros de Alimentos y el buscador sin tildes (openspec seccion-fitness). */
export const FILTROS = [
  { id: "proteina", texto: "Proteína barata" },
  { id: "liviana", texto: "Proteína liviana" },
  { id: "fibra", texto: "Fibra barata" },
  { id: "frutas", texto: "Frutas" },
  { id: "verduras", texto: "Verduras" },
  { id: "platos", texto: "Platos" },
] as const;

/** Todas las palabras del pedido estan en el nombre: sin tildes ni mayusculas. */
export function coincide(nombre: string, consulta: string): boolean {
  const texto = normalizar(nombre);
  return normalizar(consulta)
    .split(" ")
    .filter(Boolean)
    .every((palabra) => texto.includes(palabra));
}

