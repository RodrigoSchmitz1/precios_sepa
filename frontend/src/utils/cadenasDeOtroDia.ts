import { fechaCorta } from "./formato";
import { nombreCadena } from "./nombres";
import { listarConY } from "./texto";

/*
  Algunos dias el ZIP de SEPA llega sin una empresa. Mientras no pase el tope
  (7 dias, lo controla dbt) sus precios siguen en la comparacion y el sitio no
  avisa: cambian poco, y el detalle de cada producto dice de que dia son. Pasado
  el tope la cadena sale de la comparacion y eso si se dice. Ver
  docs/DECISIONES.md, "Datos que se pierden en silencio".
*/

export type CadenaDeOtroDia = { cadena: string; fecha_precio: string };

/** con_precios: hay un ultimo archivo suyo que mostrar (openspec ultimo-precio-de-un-super-ausente). */
export type CadenaAusente = { cadena: string; ultimo_precio: string; con_precios?: boolean };

/** ausentes puede faltar: una API anterior no lo manda. */
export type CadenasDeOtroDia = {
  fecha_datos: string | null;
  cadenas: CadenaDeOtroDia[];
  ausentes?: CadenaAusente[];
};

/** Las ausentes que tienen sucursal en la zona. Sin zona, ninguna. */
export function ausentesDeLaZona(datos: CadenasDeOtroDia | null | undefined, cadenas: string[] | null): CadenaAusente[] {
  const enZona = new Set((cadenas ?? []).map(nombreCadena));
  return (datos?.ausentes ?? []).filter((a) => enZona.has(nombreCadena(a.cadena)));
}

/** Parado en un Coto, no encontrarlo sin explicacion parece una falla (uso real, 2027-01-01). */
export function textoDeAusente(a: CadenaAusente): string {
  if (a.con_precios) return textoDePreciosViejos(a.cadena, a.ultimo_precio);
  return `${nombreCadena(a.cadena)} no publica sus precios desde el ${fechaCorta(a.ultimo_precio)}. Cuando vuelva a publicarlos, los ves acá.`;
}

/** La unica frase de los precios viejos: se lee antes del primero. */
export function textoDePreciosViejos(cadena: string, fecha: string): string {
  return `Precios del ${fechaCorta(fecha)}. ${nombreCadena(cadena)} no los actualiza desde ese día y pueden haber cambiado.`;
}

/** La fecha al lado de cada precio viejo. */
export const delDia = (fecha: string) => `del ${fechaCorta(fecha)}`;

/** El texto del aviso, o null si ninguna cadena quedo afuera. */
export function textoCadenasDeOtroDia(datos: CadenasDeOtroDia | null | undefined): string | null {
  const ausentes = datos?.ausentes ?? [];
  if (ausentes.length === 0) return null;
  const porFecha = new Map<string, string[]>();
  for (const a of ausentes) porFecha.set(a.ultimo_precio, [...(porFecha.get(a.ultimo_precio) ?? []), a.cadena]);
  const nombres = listarConY(ausentes.map((a) => a.cadena));
  const fechas = [...porFecha.keys()].sort().reverse();
  if (fechas.length === 1) {
    return `Sin ${nombres} en la comparación: su último precio en SEPA es del ${fechaCorta(fechas[0])}.`;
  }
  const detalle = listarConY(fechas.map((f) => `${listarConY(porFecha.get(f) ?? [])} el ${fechaCorta(f)}`));
  return `Sin ${nombres} en la comparación. Último precio en SEPA: ${detalle}.`;
}

/** La etiqueta de una fila cuyo precio no es del dia, o null si lo es. */
export function etiquetaFechaPrecio(fechaPrecio: string | undefined, fechaDatos: string | undefined): string | null {
  if (!fechaPrecio || !fechaDatos || fechaPrecio === fechaDatos) return null;
  const corta = fechaCorta(fechaPrecio);
  return corta ? `precio del ${corta}` : null;
}
