/*
  Las cadenas con carrito armado desde Changuito, con su nombre de SEPA (openspec
  carrito-del-super, carrito-solo-carrefour-y-dia, carrito-changomas-comodin-toledo): Carrefour, Dia,
  ChangoMas, Comodin y Toledo. Las banderas de un mismo sitio (Hiper, Market y
  Express; las tres de ChangoMas; Comodin y Maxi Comodin) son una sola opcion.
  Jumbo, Disco, Vea y Coto no abren un carrito armado desde afuera y no se ofrecen.
*/
export const SITIO_DE_CADENA: Record<string, string> = {
  Carrefour: "Carrefour",
  "Market (Carrefour)": "Carrefour",
  "Express (Carrefour)": "Carrefour",
  Dia: "Día",
  Changomas: "ChangoMás",
  SuperChangomas: "ChangoMás",
  HiperChangomas: "ChangoMás",
  Comodin: "Comodín",
  "Maxi Comodin": "Comodín",
  Toledo: "Toledo",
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
