import { useEffect, useState } from "react";
import { obtenerOrigenCadenas } from "../api/client";

/*
  Las cadenas cuyo precio sale de su tienda online y no de SEPA (openspec
  sumar-monarca; hoy Monarca, de Tandil). Se piden una vez por visita y las
  comparten el detalle de un producto, Tu lista y las promos. Lo dice el seed
  (via la API), no el nombre de la cadena.

  Si el pedido falla, el conjunto queda vacio: la pagina se ve igual, solo sin
  la aclaracion.
*/
let pedido: Promise<Set<string>> | null = null;

export function reiniciarCadenasTiendaOnlineParaTests() {
  pedido = null;
}

const VACIO: ReadonlySet<string> = new Set();

export function useCadenasTiendaOnline(): ReadonlySet<string> {
  const [cadenas, setCadenas] = useState<ReadonlySet<string>>(VACIO);
  useEffect(() => {
    let cancelado = false;
    pedido ??= Promise.resolve()
      .then(() => obtenerOrigenCadenas())
      .then((r) => new Set(Array.isArray(r?.tienda_online) ? r.tienda_online : []));
    pedido
      .then((s) => !cancelado && s.size > 0 && setCadenas(s))
      .catch(() => {
        pedido = null;
      });
    return () => {
      cancelado = true;
    };
  }, []);
  return cadenas;
}
