/* Como se leen las filas de un super que dejo de publicar (openspec ultimo-precio-de-un-super-ausente). */
import type { Oferta, PrecioViejo } from "../types";
import { aclaracionesDeCompra } from "./aclaracionesDePromo";
import { fechaCorta, formatearPesos } from "./formato";

/** Solo los de super de la zona; sin zona, ninguno. */
export function preciosViejosDeLaZona(precios: PrecioViejo[] | undefined, enZona: Set<string> | null): PrecioViejo[] {
  return enZona ? (precios ?? []).filter((p) => enZona.has(p.cadena)) : [];
}

export const lineaDeOfertaVieja = (o: Oferta) => (o.descuento_pct > 0 ? `Antes ${formatearPesos(o.precio_lista)}` : "Precio de lista");

export function aclaracionesDeOfertaVieja(o: Oferta, tiendaOnline: ReadonlySet<string>): string {
  const vigencia = o.descuento_pct > 0 && o.vigente_hasta ? `Hasta el ${fechaCorta(o.vigente_hasta)}` : null;
  return [vigencia, ...aclaracionesDeCompra({ ...o, mayorista: false }, tiendaOnline)].filter(Boolean).join(" · ");
}
