/* Las pestañas de Fitness y su direccion (openspec seccion-fitness). */

export const PESTANAS = [
  { id: "hoy", ruta: "/fitness", texto: "Hoy" },
  { id: "progreso", ruta: "/fitness/progreso", texto: "Progreso" },
  { id: "alimentos", ruta: "/fitness/alimentos", texto: "Alimentos" },
] as const;

/** La pestaña de una direccion: cualquier otra cosa abre Hoy. */
export function pestanaDe(pathname: string): (typeof PESTANAS)[number]["id"] {
  const limpio = pathname.replace(/\/+$/, "");
  return PESTANAS.find((p) => p.ruta === limpio && p.id !== "hoy")?.id ?? "hoy";
}
