/** Lo consumido contra la meta de calorias, de 0 a 1 (el anillo no pasa de lleno). */
export function avanceDelAnillo(kcal: number, meta?: number): number | null {
  if (!meta || meta <= 0) return null;
  return Math.min(Math.max(kcal / meta, 0), 1);
}
