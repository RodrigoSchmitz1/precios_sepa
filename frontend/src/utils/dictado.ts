/*
  De lo dictado o escrito a la lista (openspec dictar-la-lista). La API parte
  el texto y elige un producto por item (el mas comun: el de los basicos o el
  primero del buscador); aca se arma lo que se anota y lo que no se encontro.
*/
import type { ItemLista, RenglonInterpretado } from "../types";
import { MAXIMO_UNIDADES, sumarListas, textoPedido } from "./lista";
import { nombreParaLista } from "./nombreParaLista";

/** Cuanto queda a la vista el "Anotamos N cosas · Deshacer". */
export const SEGUNDOS_PARA_DESHACER_ANOTADO = 8;

export type Anotacion = {
  items: ItemLista[];
  /** Lo que se dijo y no trajo ningun producto, tal como se dijo. */
  noEncontrados: string[];
};

export function anotacionDeRenglones(renglones: RenglonInterpretado[]): Anotacion {
  const items: ItemLista[] = [];
  const noEncontrados: string[] = [];
  for (const r of renglones) {
    const elegido = r.candidatos[0];
    if (!elegido) {
      if (r.texto.trim()) noEncontrados.push(r.texto.trim());
      continue;
    }
    const pedido = textoPedido(r.busqueda || r.texto);
    const repetido = items.find((i) => i.id_producto === elegido.id_producto);
    if (repetido) {
      // "leche ... leche": se anota una vez, con la cantidad mayor.
      repetido.cantidad = Math.max(repetido.cantidad, r.cantidad);
      continue;
    }
    items.push({
      id_producto: elegido.id_producto,
      nombre: nombreParaLista(elegido),
      cantidad: Math.min(Math.max(r.cantidad, 1), MAXIMO_UNIDADES),
      categoria: elegido.categoria,
      ...(pedido ? { pedido } : {}),
    });
  }
  return { items, noEncontrados };
}

/** Cuantos de los items entran en la lista y cuantos quedan afuera por el tope. */
export function cuantosEntran(lista: ItemLista[], items: ItemLista[]): { nuevos: number; afuera: number } {
  const despues = sumarListas(lista, items);
  const ids = new Set(despues.map((i) => i.id_producto));
  const afuera = items.filter((i) => !ids.has(i.id_producto)).length;
  return { nuevos: items.length - afuera, afuera };
}

/** Lo escrito en un solo renglon se lee como lo dictado: "leche fideos yerba"
 *  sin comas tambien son tres cosas. Un texto de varios renglones es una lista
 *  pegada y cada renglon es un producto. */
export function seLeeComoDictado(texto: string): boolean {
  return !/[\r\n]/.test(texto.trim());
}
