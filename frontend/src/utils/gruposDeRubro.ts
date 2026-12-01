/*
  El selector de Mas barato (openspec diseno-v2): las 66 categorias agrupadas
  en cuatro, a partir del rubro de cada una (la taxonomia del sitio).
*/
export const GRUPOS = ["Alimentos", "Limpieza", "Higiene", "Otros"] as const;
export type Grupo = (typeof GRUPOS)[number];

export function grupoDeRubro(rubro: string | null | undefined): Grupo {
  if (rubro === "Limpieza") return "Limpieza";
  if (rubro === "Higiene" || rubro === "Bebes") return "Higiene";
  if (rubro === "No alimentario" || rubro === "Mascotas") return "Otros";
  return "Alimentos";
}
