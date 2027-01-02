/*
  Que promo bancaria se avisa (openspec aviso-de-promo-bancaria). La misma regla
  esta en api/avisos_promos.py: la app no puede preguntarle al servidor antes de
  activar, porque mandaria los bancos sin permiso. Las dos se prueban con
  api/fixtures/aviso_de_promo.json: un cambio va en los dos lados.
*/
import type { PromoBancaria } from "../types";
import { diaDeLaSemana, type DiaSemana } from "./promosBancarias";
import { sumarDias } from "./topes";

/** Con la revision mas vieja que esto, la promo no se avisa. */
export const DIAS_DE_REVISION = 31;
/** Despues de un aviso, el que sigue puede caer recien a los seis dias. */
export const DIAS_ENTRE_AVISOS = 6;
/** La ventana en la que se elige. */
export const DIAS_DE_VENTANA = 7;

export type PreferenciasDeAviso = {
  bancos: string[];
  segmentos: string[];
  /** Los super elegidos, con los nombres de la API ("Dia", no "Día"). */
  cadenas: string[];
  /** Un dia fijo, o null: el que mas devuelve. */
  dia: DiaSemana | null;
};

export type PromoElegida = { promo: PromoBancaria; fecha: string; cadena: string };

/** El super en que esa promo sirve ese dia para el aviso, o null. */
export function superDelAviso(promo: PromoBancaria, prefs: PreferenciasDeAviso, fecha: string): string | null {
  if (!prefs.bancos.includes(promo.entidad)) return null;
  if (promo.segmento && !prefs.segmentos.includes(promo.segmento)) return null;
  if (promo.canal === "online" || (promo.rubros?.length ?? 0) > 0) return null;
  if (fecha < promo.vigente_desde || fecha > promo.vigente_hasta) return null;
  if (promo.revisada < sumarDias(fecha, -DIAS_DE_REVISION)) return null;
  if (!promo.dias.includes(diaDeLaSemana(fecha))) return null;
  return promo.cadenas.find((c) => prefs.cadenas.includes(c)) ?? null;
}

const porOrden = (a: PromoElegida, b: PromoElegida): number =>
  b.promo.porcentaje - a.promo.porcentaje ||
  // Sin tope es el mayor.
  (b.promo.tope ?? Number.MAX_SAFE_INTEGER) - (a.promo.tope ?? Number.MAX_SAFE_INTEGER) ||
  a.fecha.localeCompare(b.fecha) ||
  (a.promo.id < b.promo.id ? -1 : 1);

/** La mejor de cada dia de la ventana que empieza en `desde` (null si ese dia no hay). */
export function mejorDeCadaDia(promos: PromoBancaria[], prefs: PreferenciasDeAviso, desde: string): { fecha: string; mejor: PromoElegida | null }[] {
  return Array.from({ length: DIAS_DE_VENTANA }, (_, i) => {
    const fecha = sumarDias(desde, i);
    const delDia = promos.flatMap((promo) => {
      const cadena = superDelAviso(promo, prefs, fecha);
      return cadena ? [{ promo, fecha, cadena }] : [];
    });
    return { fecha, mejor: delDia.sort(porOrden)[0] ?? null };
  });
}

/** Donde empieza la ventana: hoy o, si ya hubo un aviso, a los seis dias de ese. */
export function desdeCuando(hoy: string, ultimoAviso: string | null): string {
  const libre = ultimoAviso ? sumarDias(ultimoAviso, DIAS_ENTRE_AVISOS) : hoy;
  return libre > hoy ? libre : hoy;
}

/** La promo del proximo aviso. Se avisa el dia en que `fecha` es hoy. */
export function elegirPromo(promos: PromoBancaria[], prefs: PreferenciasDeAviso, hoy: string, ultimoAviso: string | null): PromoElegida | null {
  const candidatas = mejorDeCadaDia(promos, prefs, desdeCuando(hoy, ultimoAviso))
    .filter((d) => !prefs.dia || diaDeLaSemana(d.fecha) === prefs.dia)
    .flatMap((d) => (d.mejor ? [d.mejor] : []));
  return candidatas.sort(porOrden)[0] ?? null;
}
