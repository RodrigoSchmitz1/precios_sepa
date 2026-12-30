/*
  Tu lista se guarda en el navegador, como Tu canasta: sin cuentas ni backend.
  Todos los accesos van envueltos porque en modo incognito o con el storage
  lleno localStorage tira excepcion, y que falle el guardado no puede romper la
  pagina.
*/
import type { ItemLista } from "../types";

const CLAVE = "changuito.lista.v1";
export const MAXIMO_PRODUCTOS = 50;
export const MAXIMO_UNIDADES = 99;

export function leerLista(): ItemLista[] {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return [];
    const datos: unknown = JSON.parse(crudo);
    if (!Array.isArray(datos)) return [];
    return datos
      .filter(
        (x): x is ItemLista =>
          typeof x?.id_producto === "string" && typeof x?.nombre === "string" && Number.isInteger(x?.cantidad)
      )
      .map((x) => {
        const item = { ...x, cantidad: Math.min(Math.max(x.cantidad, 1), MAXIMO_UNIDADES) };
        // Lo pedido (dictar-la-lista) es opcional: si no es un texto corto, se descarta.
        if (!pedidoValido(item.pedido)) delete item.pedido;
        if (item.tachado !== true) delete item.tachado;
        if (!Number.isFinite(item.orden)) delete item.orden;
        return item;
      })
      .slice(0, MAXIMO_PRODUCTOS);
  } catch {
    return [];
  }
}

export function guardarLista(lista: ItemLista[]): void {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    /* sin persistencia, la lista sigue funcionando en esta visita */
  }
}

export const CLAVE_LISTA = CLAVE;

/** Donde queda la lista, segun haya cuenta o no (lista-compartida-en-vivo). */
export const dondeSeGuarda = (conCuenta: boolean) =>
  conCuenta ? "La lista se guarda en tu cuenta; en un hogar, la ven y la cambian sus miembros." : "La lista se guarda en este navegador.";

/** Lo que dijo o escribio la persona ("Fideos"): hasta 60 caracteres. */
export const MAXIMO_PEDIDO = 60;

function pedidoValido(pedido: unknown): pedido is string {
  return typeof pedido === "string" && pedido.trim().length > 0 && pedido.length <= MAXIMO_PEDIDO;
}

/** "fideos tirabuzón" -> "Fideos tirabuzón": como se muestra arriba del producto. */
export function textoPedido(busqueda: string): string {
  const limpio = busqueda.trim().replace(/\s+/g, " ").slice(0, MAXIMO_PEDIDO);
  return limpio.charAt(0).toLocaleUpperCase("es-AR") + limpio.slice(1);
}

/**
 * Cambia un producto por otro en el mismo lugar, con la cantidad y lo pedido
 * del anterior (dictar-la-lista), salvo que el nuevo traiga lo pedido corregido. Si el nuevo ya estaba en la lista, quedan
 * juntos en el lugar del anterior con la cantidad mayor.
 */
export function cambiarEnLista(lista: ItemLista[], idViejo: string, nuevo: ItemLista): ItemLista[] {
  const viejo = lista.find((i) => i.id_producto === idViejo);
  if (!viejo) return lista;
  if (nuevo.id_producto === idViejo) return lista;
  const repetido = lista.find((i) => i.id_producto === nuevo.id_producto);
  const pedido = nuevo.pedido ?? viejo.pedido ?? repetido?.pedido;
  const reemplazo: ItemLista = {
    ...nuevo,
    cantidad: Math.max(viejo.cantidad, repetido?.cantidad ?? 0),
    ...(pedido ? { pedido } : {}),
  };
  if (!reemplazo.pedido) delete reemplazo.pedido;
  // Queda en el mismo lugar tambien en los otros telefonos del hogar.
  if (viejo.orden !== undefined) reemplazo.orden = viejo.orden;
  delete reemplazo.tachado;
  delete reemplazo.grupo;
  return lista
    .filter((i) => i.id_producto !== nuevo.id_producto)
    .map((i) => (i.id_producto === idViejo ? reemplazo : i));
}

/** Agrega un producto si no estaba y si la lista no llego al tope; si no,
 *  devuelve la misma lista (el mismo objeto: React no re-renderiza). */
export function agregarALista(lista: ItemLista[], item: ItemLista): ItemLista[] {
  if (lista.some((i) => i.id_producto === item.id_producto) || lista.length >= MAXIMO_PRODUCTOS) return lista;
  return [...lista, { ...item, cantidad: Math.min(Math.max(item.cantidad, 1), MAXIMO_UNIDADES) }];
}

/*
  La lista en un link (openspec compartir-y-pegar-la-lista): viaja entera, sin
  guardar nada en el servidor. /lista?l=<id>x<cant>-<id>x<cant>... Van "x" y "-"
  porque WhatsApp y los navegadores no los escapan (la coma si, %2C). Una
  cantidad 1 no se escribe. La API lee el mismo formato para la tarjeta del link
  (api/compartir.py, productos_en_link).
*/
const ITEM_DEL_LINK = /^(\d{4,14})(?:x(\d{1,2}))?$/;

export function listaALink(lista: Pick<ItemLista, "id_producto" | "cantidad">[]): string {
  return lista
    .slice(0, MAXIMO_PRODUCTOS)
    .map((i) => (i.cantidad > 1 ? `${i.id_producto}x${Math.min(i.cantidad, MAXIMO_UNIDADES)}` : i.id_producto))
    .join("-");
}

/** Los productos de un link: sin codigos invalidos ni repetidos, con las
 *  cantidades en 1..99 y como mucho 50. */
export function listaDelLink(valor: string | null | undefined): { id_producto: string; cantidad: number }[] {
  const vistos = new Set<string>();
  const items: { id_producto: string; cantidad: number }[] = [];
  for (const parte of (valor ?? "").split("-")) {
    const m = ITEM_DEL_LINK.exec(parte.trim());
    if (!m || vistos.has(m[1])) continue;
    vistos.add(m[1]);
    items.push({ id_producto: m[1], cantidad: Math.min(Math.max(Number(m[2] ?? 1), 1), MAXIMO_UNIDADES) });
    if (items.length >= MAXIMO_PRODUCTOS) break;
  }
  return items;
}

/** La lista propia mas la recibida: los nuevos al final y, en un producto
 *  repetido, la cantidad mayor. Respeta el tope de productos. */
export function sumarListas(propia: ItemLista[], recibida: ItemLista[]): ItemLista[] {
  const resultado = propia.map((i) => ({ ...i }));
  for (const item of recibida) {
    const existente = resultado.find((i) => i.id_producto === item.id_producto);
    if (existente) {
      existente.cantidad = Math.max(existente.cantidad, item.cantidad);
      if (!existente.pedido && item.pedido) existente.pedido = item.pedido;
    }
    else if (resultado.length < MAXIMO_PRODUCTOS) {
      const nuevo = { ...item };
      delete nuevo.tachado;
      resultado.push(nuevo);
    }
  }
  return resultado;
}

/** Tacha o destacha un producto (openspec lista-compartida-en-vivo). */
export function tacharEnLista(lista: ItemLista[], idProducto: string): ItemLista[] {
  return lista.map((i) => {
    if (i.id_producto !== idProducto) return i;
    const copia: ItemLista = { ...i, tachado: true };
    if (i.tachado) delete copia.tachado;
    return copia;
  });
}

/** "Termine la compra": quedan los que no estaban tachados. */
export function sacarTachados(lista: ItemLista[]): ItemLista[] {
  return lista.filter((i) => !i.tachado);
}

/** "Deshacer" de "Termine la compra" y de "vaciar": lo que se saco vuelve a su
 *  lugar, sin perder lo que haya cambiado mientras tanto. */
export function devolverSacados(antes: ItemLista[], actual: ItemLista[], seSaco: (i: ItemLista) => boolean): ItemLista[] {
  const ahora = new Map(actual.map((i) => [i.id_producto, i]));
  const estaban = new Set(antes.map((i) => i.id_producto));
  const vuelven = antes.flatMap((i) => ahora.get(i.id_producto) ?? (seSaco(i) ? [i] : []));
  return [...vuelven, ...actual.filter((i) => !estaban.has(i.id_producto))].slice(0, MAXIMO_PRODUCTOS);
}
