/*
  Las direcciones de Comunidad y las pantallas apiladas (openspec
  comunidad-como-red-social). La principal queda montada abajo; cada direccion
  de adentro es una pantalla encima. Sin React.
*/

export type Solapa = "todo" | "desafios" | "siguiendo";
export type Tipo = "video" | "persona" | "marca" | "desafio" | "sumar";
export type Ruta = { tipo: Tipo; id: string };

export type Entrada = {
  key: string;
  ruta: Ruta;
  /** La direccion con la que se entro a la seccion: "Volver" no puede usar el historial. */
  directa: boolean;
  /** Se esta cerrando. */
  saliendo: boolean;
  /** Lo que se habia tocado, para devolverle el foco y crecer desde ahi. */
  desde: HTMLElement | null;
};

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

export const direccionDeSolapa = (s: Solapa) => (s === "todo" ? "/comunidad" : `/comunidad?v=${s}`);

/** La solapa que queda abajo cuando se entra derecho a una pantalla. */
export function solapaDe(ruta: Ruta): Solapa {
  if (ruta.tipo === "desafio" || ruta.tipo === "sumar") return "desafios";
  return ruta.tipo === "marca" ? "siguiendo" : "todo";
}

/**
 * La pila despues de cambiar de direccion. Volver deja la pantalla de arriba
 * marcada como saliendo, para que se anime; las demas que sobren se sacan.
 */
export function siguientePila(
  pila: readonly Entrada[],
  cambio: { key: string; ruta: Ruta | "principal"; reemplaza: boolean; desde: HTMLElement | null; primera: boolean },
): Entrada[] {
  const vivas = pila.filter((e) => !e.saliendo);
  const cerrar = (desdeIndice: number): Entrada[] => {
    const arriba = vivas.slice(desdeIndice).at(-1);
    return arriba ? [...vivas.slice(0, desdeIndice), { ...arriba, saliendo: true }] : vivas.slice(0, desdeIndice);
  };
  const { key, ruta, reemplaza, desde, primera } = cambio;
  if (ruta === "principal") return cerrar(0);
  const conocida = vivas.findIndex((e) => e.key === key);
  if (conocida >= 0) return cerrar(conocida + 1);
  const entrada: Entrada = { key, ruta, desde, directa: primera, saliendo: false };
  if (reemplaza) return [...vivas.slice(0, -1), { ...entrada, directa: vivas.at(-1)?.directa ?? primera }];
  return [...vivas, entrada];
}
