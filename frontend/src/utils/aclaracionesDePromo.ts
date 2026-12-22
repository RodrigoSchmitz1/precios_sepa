import type { PromoVidriera } from "../types";
import { etiquetaMayorista } from "./mayoristas";
import { TEXTO_TIENDA_ONLINE } from "./origenPrecio";

/** Lo que cambia la compra de una promo de Inicio: de donde sale y como se compra. */
export function aclaracionesDeCompra(promo: PromoVidriera, tiendaOnline: ReadonlySet<string>): string[] {
  return [
    etiquetaMayorista(promo),
    tiendaOnline.has(promo.cadena) ? TEXTO_TIENDA_ONLINE : null,
    promo.condicion ?? null,
    promo.requiere_compra_multiple ? "llevando varios" : null,
  ].filter((a): a is string => !!a);
}
