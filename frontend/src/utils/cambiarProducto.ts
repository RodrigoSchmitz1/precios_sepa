/*
  Las opciones para cambiar un producto de la lista (openspec dictar-la-lista),
  a partir de una sola cotizacion con cantidad 1: el precio mas bajo entre los
  super de la zona y en cuantos esta. Sin zona, el mas bajo del pais.
*/
import type { ProductoComparado, ResultadoLista } from "../types";
import { listarConY } from "./texto";

export type OrdenCambio = "comunes" | "baratos";

export type OpcionCambio = {
  producto: ResultadoLista["productos"][number];
  /** El precio mas bajo en la zona (o en el pais sin zona). null si ninguna cadena de la zona lo tiene. */
  precio: number | null;
  /** "En 12 súper de tu zona", "Solo en Día", "No está en tu zona", "En 9 cadenas del país". */
  donde: string;
};

/** Una opcion por marca y despues el resto: la pregunta es "¿de que marca?". */
export function unaPorMarcaPrimero(productos: ProductoComparado[]): ProductoComparado[] {
  const marcas = new Set<string>();
  const primeros: ProductoComparado[] = [];
  const resto: ProductoComparado[] = [];
  for (const p of productos) {
    const marca = (p.marca ?? p.id_producto).trim().toLowerCase();
    (marcas.has(marca) ? resto : primeros).push(p);
    marcas.add(marca);
  }
  return [...primeros, ...resto];
}

/** Las opciones en el orden pedido (el de los ids: el producto de ahora y los mas comunes primero). */
export function opcionesParaCambiar(r: ResultadoLista, ids: string[], cadenasZona: Set<string> | null): OpcionCambio[] {
  const porId = new Map(r.productos.map((p) => [p.id_producto, p]));
  const opciones: OpcionCambio[] = [];
  for (const id of ids) {
    const p = porId.get(id);
    if (!p) continue;
    const cadenas = Object.keys(p.precios ?? {});
    if (cadenasZona && r.zona) {
      const enZona = cadenas.filter((c) => cadenasZona.has(c));
      const barato = r.zona.mas_barato[id];
      const donde =
        enZona.length === 0
          ? "No está en los súper de tu zona"
          : enZona.length === 1
            ? `Solo en ${enZona[0]}`
            : enZona.length <= 2
              ? `En ${listarConY(enZona)}`
              : `En ${enZona.length} súper de tu zona`;
      opciones.push({ producto: p, precio: enZona.length > 0 && barato ? barato.precio : null, donde });
    } else {
      const n = cadenas.length || p.cadenas;
      opciones.push({ producto: p, precio: p.mas_barato.precio, donde: n === 1 ? `Solo en ${p.mas_barato.cadena}` : `En ${n} cadenas del país` });
    }
  }
  return opciones;
}
