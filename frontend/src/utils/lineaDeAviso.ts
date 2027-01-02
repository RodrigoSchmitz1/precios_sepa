/*
  Lo que dice la linea del aviso en Inicio (openspec aviso-de-promo-bancaria).
  La promo sale de la misma regla que usa el servidor; aca se decide ademas desde
  que dia mirar segun la hora.
*/
import type { PromoBancaria } from "../types";
import { elegirPromo, type PreferenciasDeAviso, type PromoElegida } from "./avisoDePromo";
import { hoyEnArgentina } from "./gastos";
import { nombreCadena } from "./nombres";
import { diaDeLaSemana, type Tarjetas } from "./promosBancarias";
import { sumarDias } from "./topes";

const HORA = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "Market (Carrefour)" es de Carrefour: sacar un super saca todos sus formatos. */
export function familiaDeSuper(cadena: string): string {
  return nombreCadena(/\(([^)]+)\)$/.exec(cadena)?.[1] ?? cadena);
}

export function preferenciasDeAviso(tarjetas: Tarjetas, cadenasZona: string[], sacados: string[], dia: PreferenciasDeAviso["dia"]): PreferenciasDeAviso {
  return {
    bancos: tarjetas.entidades,
    segmentos: tarjetas.segmentos,
    cadenas: cadenasZona.filter((c) => !sacados.includes(familiaDeSuper(c))),
    dia,
  };
}

export type ProximoAviso = {
  elegida: PromoElegida | null;
  esHoy: boolean;
  /** El aviso de hoy ya salio. */
  yaAvisado: boolean;
};

export function proximoAviso(promos: PromoBancaria[], prefs: PreferenciasDeAviso, ultimoAviso: string | null, ahora = new Date()): ProximoAviso {
  const hoy = hoyEnArgentina(ahora);
  if (ultimoAviso === hoy) {
    const deHoy = elegirPromo(promos, { ...prefs, dia: diaDeLaSemana(hoy) }, hoy, null);
    if (deHoy?.fecha === hoy) return { elegida: deHoy, esHoy: true, yaAvisado: true };
  }
  // Pasadas las 9:30 ya corrio el ultimo envio del dia: lo de hoy no se va a avisar.
  const desde = HORA.format(ahora) >= "09:30" ? sumarDias(hoy, 1) : hoy;
  const elegida = elegirPromo(promos, prefs, desde, ultimoAviso);
  return { elegida, esHoy: elegida?.fecha === hoy, yaAvisado: false };
}
