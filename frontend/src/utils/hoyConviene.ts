import type { PromoBancaria, PromoVidriera } from "../types";
import { conCadenasDePantalla, diaDeLaSemana, promosDelDia, type Tarjetas } from "./promosBancarias";

/** Cuantas ofertas muestra "Hoy conviene" (openspec portada-del-ahorro). */
export const OFERTAS_DE_HOY = 3;

export type OfertaDeHoy = { promo: PromoVidriera; banco: PromoBancaria | null };

/**
 * Las primeras ofertas fuertes de la vidriera, cada una con la mejor promo de
 * banco o billetera que vale hoy en la cadena: de tus tarjetas si marcaste
 * alguna. Solo las que sirven comprando cualquier cosa en la sucursal: sin las
 * online, las limitadas a un rubro ni las de un segmento que no marcaste.
 */
export function ofertasDeHoy(fuertes: PromoVidriera[], bancarias: PromoBancaria[], tarjetas: Tarjetas, hoy: string): OfertaDeHoy[] {
  const vigentes = conCadenasDePantalla(bancarias).filter(
    (p) =>
      p.vigente_desde <= hoy &&
      hoy <= p.vigente_hasta &&
      p.canal !== "online" &&
      !(p.rubros && p.rubros.length > 0) &&
      (!p.segmento || tarjetas.segmentos.includes(p.segmento))
  );
  const dia = diaDeLaSemana(hoy);
  return fuertes.slice(0, OFERTAS_DE_HOY).map((promo) => ({
    promo,
    banco: promosDelDia(vigentes, dia, [promo.cadena], tarjetas)[0] ?? null,
  }));
}
