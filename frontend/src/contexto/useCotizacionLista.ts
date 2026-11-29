import { useEffect, useState } from "react";
import { cotizarLista } from "../api/client";
import type { ItemLista, ResultadoLista } from "../types";

/*
  La cotizacion de la lista, compartida (openspec diseno-v2): la tarjeta de tu
  compra y "Con que pagar esta semana" estan en la misma portada y piden lo
  mismo. Se guarda la promesa por clave (productos, cantidades y cadenas de la
  zona), asi el segundo componente no repite el pedido.
*/
const pedidos = new Map<string, Promise<ResultadoLista>>();
const MAXIMO_GUARDADOS = 20;

export function reiniciarCotizacionesParaTests() {
  pedidos.clear();
}

export function claveDeCotizacion(lista: ItemLista[], cadenas: string[]): string {
  return lista.length > 0 ? JSON.stringify([lista.map((i) => [i.id_producto, i.cantidad]), cadenas]) : "";
}

function pedir(clave: string): Promise<ResultadoLista> {
  let pedido = pedidos.get(clave);
  if (!pedido) {
    const [pares, cadenas] = JSON.parse(clave) as [[string, number][], string[]];
    pedido = Promise.resolve().then(() => cotizarLista(pares.map(([id_producto, cantidad]) => ({ id_producto, cantidad })), cadenas));
    pedido.catch(() => pedidos.delete(clave));
    pedidos.set(clave, pedido);
    while (pedidos.size > MAXIMO_GUARDADOS) pedidos.delete(pedidos.keys().next().value!);
  }
  return pedido;
}

/** La cotizacion de esta clave, o null mientras llega o si fallo. Clave vacia: no pide nada. */
export function useCotizacionLista(clave: string): ResultadoLista | null {
  const [estado, setEstado] = useState<{ clave: string; resultado: ResultadoLista | null } | null>(null);
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    pedir(clave)
      .then((resultado) => !cancelado && setEstado({ clave, resultado }))
      .catch(() => !cancelado && setEstado({ clave, resultado: null }));
    return () => {
      cancelado = true;
    };
  }, [clave]);
  return clave && estado?.clave === clave ? estado.resultado : null;
}
