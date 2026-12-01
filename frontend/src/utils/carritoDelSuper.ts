import type { ItemLista } from "../types";

/*
  Que cadenas tienen tienda online soportada para llevar la compra (openspec
  carrito-del-super), con su nombre de SEPA. Carrefour, Market y Express venden
  en el mismo sitio: se ofrece una sola opcion "Carrefour".
*/
export const SITIO_DE_CADENA: Record<string, string> = {
  Carrefour: "Carrefour",
  "Market (Carrefour)": "Carrefour",
  "Express (Carrefour)": "Carrefour",
  Dia: "Día",
  Jumbo: "Jumbo",
  Disco: "Disco",
  Vea: "Vea",
  Coto: "Coto",
};

/** Las cadenas de la zona con tienda soportada, una por sitio, en el orden de la zona. */
export function cadenasParaLlevar(cadenasZona: string[]): { cadena: string; sitio: string }[] {
  const vistos = new Set<string>();
  const opciones: { cadena: string; sitio: string }[] = [];
  for (const cadena of cadenasZona) {
    const sitio = SITIO_DE_CADENA[cadena];
    if (!sitio || vistos.has(sitio)) continue;
    vistos.add(sitio);
    opciones.push({ cadena, sitio });
  }
  return opciones;
}

/** La clave de los tildes de la lista por producto: cambia si cambia la lista. */
export function claveDeTildes(cadena: string, lista: ItemLista[]): string {
  const huella = lista.map((i) => `${i.id_producto}x${i.cantidad}`).sort().join(",");
  return `changuito.carrito.v1:${SITIO_DE_CADENA[cadena] ?? cadena}:${huella}`;
}

export function leerTildes(clave: string): string[] {
  try {
    const valor = JSON.parse(window.localStorage.getItem(clave) ?? "[]");
    return Array.isArray(valor) ? valor.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function guardarTildes(clave: string, ids: string[]) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento, los tildes duran lo que dura la pagina.
  }
}
