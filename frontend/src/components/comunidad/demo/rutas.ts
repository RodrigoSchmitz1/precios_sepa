/* Las direcciones de la demostracion de Comunidad. */

export type Solapa = "todo" | "desafios" | "siguiendo";
export type Tipo = "video" | "persona" | "marca" | "desafio" | "sumar";
export type Ruta = { tipo: Tipo; id: string };

const TIPOS: readonly string[] = ["video", "persona", "marca", "desafio", "sumar"];

/** "desafio/yerba" es una ruta; vacio es la principal; cualquier otra cosa no existe. */
export function leerRuta(resto: string): Ruta | "principal" | "nada" {
  if (!resto) return "principal";
  const [tipo, id, ...demas] = resto.split("/");
  if (!TIPOS.includes(tipo) || !id || demas.length > 0) return "nada";
  return { tipo: tipo as Tipo, id };
}

export function leerSolapa(v: string | null): Solapa {
  return v === "desafios" || v === "siguiendo" ? v : "todo";
}

export const direccionDeSolapa = (s: Solapa) => (s === "todo" ? "/comunidad/demo" : `/comunidad/demo?v=${s}`);

/** La solapa que queda abajo cuando se entra derecho a una pantalla. */
export function solapaDe(ruta: Ruta): Solapa {
  if (ruta.tipo === "desafio" || ruta.tipo === "sumar") return "desafios";
  return ruta.tipo === "marca" ? "siguiendo" : "todo";
}
