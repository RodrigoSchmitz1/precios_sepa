/*
  Las cadenas con carrito armado desde Changuito, con su nombre de SEPA (openspec
  carrito-del-super, carrito-solo-carrefour-y-dia): solo Carrefour y Dia. Hiper,
  Market y Express venden en el mismo sitio: se ofrece una sola opcion "Carrefour".
  Jumbo, Disco, Vea y Coto no abren un carrito armado desde afuera y no se ofrecen.
*/
export const SITIO_DE_CADENA: Record<string, string> = {
  Carrefour: "Carrefour",
  "Market (Carrefour)": "Carrefour",
  "Express (Carrefour)": "Carrefour",
  Dia: "Día",
};

/** Las cadenas de la zona con carrito, una por sitio, en el orden de la zona. */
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
