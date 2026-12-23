/*
  El super que la persona eligio para esta compra (openspec mi-compra-con-buscar).
  Vive en este telefono, no viaja en el link ni al hogar, y dura hasta terminar
  la compra, vaciar la lista o cambiar la zona.
*/
export type Eleccion = { cadenas: [string] | [string, string] };

const CLAVE = "changuito.compra.donde.v1";

export function leerEleccion(zona: string): Eleccion | null {
  try {
    const datos = JSON.parse(window.localStorage.getItem(CLAVE) ?? "null") as { zona?: unknown; cadenas?: unknown } | null;
    if (!datos) return null;
    if (datos.zona !== zona) {
      olvidarEleccion();
      return null;
    }
    const c = datos.cadenas;
    return Array.isArray(c) && (c.length === 1 || c.length === 2) && c.every((x) => typeof x === "string") ? { cadenas: c as Eleccion["cadenas"] } : null;
  } catch {
    return null;
  }
}

export function guardarEleccion(zona: string, eleccion: Eleccion): void {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify({ zona, cadenas: eleccion.cadenas }));
  } catch {
    /* sin persistencia, la eleccion dura lo que dura la pagina */
  }
}

export function olvidarEleccion(): void {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    /* nada que olvidar */
  }
}
