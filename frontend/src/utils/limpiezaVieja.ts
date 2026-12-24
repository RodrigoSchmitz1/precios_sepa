import { CLAVE_LISTA } from "./lista";

/*
  Al abrir se borran la canasta guardada y la compra de ejemplo, que ya no
  existen (openspec mi-compra-con-buscar). La lista propia, no.
*/
const CLAVE_EJEMPLO = "changuito.lista.ejemplo.v1";
const CLAVE_CANASTA = "precios_sepa.canasta.v1";

export function limpiarLoViejo(): void {
  try {
    // "activo": lo guardado como lista era el ejemplo, no una lista de la persona.
    if (window.localStorage.getItem(CLAVE_EJEMPLO) === "activo") window.localStorage.removeItem(CLAVE_LISTA);
    window.localStorage.removeItem(CLAVE_EJEMPLO);
    window.localStorage.removeItem(CLAVE_CANASTA);
  } catch {
    /* sin almacenamiento no hay nada que limpiar */
  }
}
