/*
  Caminatas y corridas (openspec caminatas-y-corridas): limites, distancia,
  calorias estimadas y textos. Es un dato aparte: no entra en la meta, en el
  total comido ni en la estimacion de gasto. api/espacio.py valida los mismos
  limites.
*/
import { formatearNumero } from "./formato";

export type TipoDeActividad = "caminar" | "correr";

export type Actividad = {
  id: string;
  fecha: string;
  que: TipoDeActividad;
  minutos: number;
  /** Segundos por kilometro. */
  ritmo: number;
  /** El peso con el que se anoto; sin ninguno, no va. */
  kg?: number;
};

export const MAXIMO_MINUTOS = 600;
export const MAXIMO_POR_MES = 200;
export const RITMOS: Record<TipoDeActividad, { desde: number; hasta: number; habitual: number }> = {
  caminar: { desde: 8 * 60, hasta: 20 * 60, habitual: 12 * 60 },
  correr: { desde: 3 * 60, hasta: 10 * 60, habitual: 6 * 60 },
};
/** Kcal por kilo y kilometro por encima del reposo, en terreno llano (ecuaciones del ACSM). */
export const KCAL_POR_KG_Y_KM: Record<TipoDeActividad, number> = { caminar: 0.5, correr: 1 };

export const ritmoTexto = (segundos: number) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;

export const kilometros = (a: Pick<Actividad, "minutos" | "ritmo">) => (a.minutos * 60) / a.ritmo;

/** Redondeadas a la decena; null sin peso. */
export function kcalDeActividad(a: Actividad, pesoDeAhora?: number): number | null {
  const kg = a.kg ?? pesoDeAhora;
  return kg === undefined ? null : Math.round((kg * kilometros(a) * KCAL_POR_KG_Y_KM[a.que]) / 10) * 10;
}

export const titulo = (a: Actividad) => `${a.que === "correr" ? "Corriste" : "Caminaste"} ${a.minutos} min a ${ritmoTexto(a.ritmo)} por km`;

export const distanciaTexto = (km: number) => `${formatearNumero(Math.round(km * 10) / 10)} km`;

/** Lo que se escribio en los tres campos, o por que no sirve. */
export function leerActividad(que: TipoDeActividad, minutos: string, min: string, seg: string): { minutos: number; ritmo: number } | { motivo: string } {
  const entero = (t: string) => (/^\d{1,3}$/.test(t.trim()) ? Number(t.trim()) : null);
  const duracion = entero(minutos);
  if (duracion === null || duracion < 1 || duracion > MAXIMO_MINUTOS) return { motivo: `El tiempo va de 1 a ${MAXIMO_MINUTOS} minutos.` };
  const m = entero(min);
  const s = seg.trim() === "" ? 0 : entero(seg);
  const { desde, hasta } = RITMOS[que];
  const ritmo = m === null || s === null || s > 59 ? null : m * 60 + s;
  if (ritmo === null || ritmo < desde || ritmo > hasta) return { motivo: `El ritmo para ${que} va de ${ritmoTexto(desde)} a ${ritmoTexto(hasta)} por km.` };
  return { minutos: duracion, ritmo };
}

export function esActividad(x: unknown): x is Actividad {
  const a = x as Actividad;
  return (
    !!a && typeof a.id === "string" && typeof a.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.fecha) && (a.que === "caminar" || a.que === "correr") &&
    Number.isInteger(a.minutos) && a.minutos >= 1 && a.minutos <= MAXIMO_MINUTOS && Number.isInteger(a.ritmo) && a.ritmo >= RITMOS[a.que].desde && a.ritmo <= RITMOS[a.que].hasta &&
    (a.kg === undefined || (typeof a.kg === "number" && a.kg >= 30 && a.kg <= 300))
  );
}
