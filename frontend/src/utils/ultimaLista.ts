/*
  Lo que llevaste en la ultima compra terminada desde Mi compra, aunque no la
  hayas guardado en Gastos ni escaneado el ticket: de aca sale "Repetir la ultima
  compra" desde la primera. Solo en este telefono.
*/
import type { ItemLista } from "../types";
import { hoyEnArgentina } from "./gastos";

const CLAVE = "changuito.ultima-compra.v1";
export const MINIMO_DE_LA_LISTA = 2;

export type UltimaLista = { fecha: string; items: { id_producto: string; nombre: string; cantidad: number }[] };

export function leerUltimaLista(): UltimaLista | null {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE) ?? "null") as UltimaLista | null;
    if (!d || typeof d.fecha !== "string" || !Array.isArray(d.items)) return null;
    const items = d.items.filter((i) => i && typeof i.id_producto === "string" && typeof i.nombre === "string" && Number.isInteger(i.cantidad) && i.cantidad > 0);
    return items.length >= MINIMO_DE_LA_LISTA ? { fecha: d.fecha, items } : null;
  } catch {
    return null;
  }
}

function escribir(valor: UltimaLista | null): void {
  try {
    if (valor) window.localStorage.setItem(CLAVE, JSON.stringify(valor));
    else window.localStorage.removeItem(CLAVE);
  } catch {
    /* sin almacenamiento no hay que repetir, y la compra termina igual */
  }
}

/** Recuerda lo tachado. Devuelve como volver atras, para "Deshacer". */
export function recordarCompra(lista: ItemLista[], fecha = hoyEnArgentina()): () => void {
  const antes = leerUltimaLista();
  const items = lista.filter((i) => i.tachado).map(({ id_producto, nombre, cantidad }) => ({ id_producto, nombre, cantidad }));
  if (items.length < MINIMO_DE_LA_LISTA) return () => {};
  escribir({ fecha, items });
  return () => escribir(antes);
}
