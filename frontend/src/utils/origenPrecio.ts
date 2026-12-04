/*
  La aclaracion de origen del precio (openspec sumar-monarca), en un solo lugar:
  una cadena que no informa a SEPA se compara con el precio de su tienda online,
  y la app lo dice junto al precio.
*/
export const TEXTO_TIENDA_ONLINE = "precio de su tienda online";

/** Si alguna de las cadenas (una fila puede agrupar formatos) es de tienda online. */
export function esDeTiendaOnline(cadenas: string | readonly string[], tiendaOnline: ReadonlySet<string>): boolean {
  if (tiendaOnline.size === 0) return false;
  return (typeof cadenas === "string" ? [cadenas] : cadenas).some((c) => tiendaOnline.has(c));
}
