import type { PromoMapa, PromoVidriera } from "../types";
import { etiquetaMayorista } from "./mayoristas";
import { TEXTO_TIENDA_ONLINE } from "./origenPrecio";

type ConCondiciones = Pick<PromoMapa, "cadena" | "mayorista" | "unidades_bulto"> & Partial<Pick<PromoVidriera, "condicion" | "requiere_compra_multiple">>;

/** Lo que cambia la compra de una promo en tarjeta: de donde sale y como se compra. */
export function aclaracionesDeCompra(promo: ConCondiciones, tiendaOnline: ReadonlySet<string>): string[] {
  return [
    etiquetaMayorista(promo),
    tiendaOnline.has(promo.cadena) ? TEXTO_TIENDA_ONLINE : null,
    promo.condicion ?? null,
    promo.requiere_compra_multiple ? "llevando varios" : null,
  ].filter((a): a is string => !!a);
}
