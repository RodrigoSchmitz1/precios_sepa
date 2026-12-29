import { fechaCorta } from "./formato";
import { listarConY } from "./texto";

/*
  Algunos dias el ZIP de SEPA llega sin una empresa. Mientras no pase el tope
  (7 dias, lo controla dbt) sus precios siguen en la comparacion y el sitio no
  avisa: cambian poco, y el detalle de cada producto dice de que dia son. Pasado
  el tope la cadena sale de la comparacion y eso si se dice. Ver
  docs/DECISIONES.md, "Datos que se pierden en silencio".
*/

export type CadenaDeOtroDia = { cadena: string; fecha_precio: string };

export type CadenaAusente = { cadena: string; ultimo_precio: string };

/** ausentes puede faltar: una API anterior no lo manda. */
export type CadenasDeOtroDia = {
  fecha_datos: string | null;
  cadenas: CadenaDeOtroDia[];
  ausentes?: CadenaAusente[];
};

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
