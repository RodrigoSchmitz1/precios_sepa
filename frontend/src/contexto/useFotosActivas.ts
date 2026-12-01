import { useEffect, useState } from "react";
import { obtenerEstadoGastos } from "../api/client";

/*
  Si la API lee fotos de tickets (openspec arreglos-del-consejo). La barra del
  celular lo usa para no mostrar una camara que abre un monto a mano. Se pide
  una sola vez por carga de la app; mientras no llega, o si falla, cuenta como
  apagada (lo seguro: decir "Anotar" y no prometer la foto).
*/
let pedido: Promise<boolean> | null = null;
let conocido: boolean | null = null;

function pedirUnaVez(): Promise<boolean> {
  if (!pedido) {
    pedido = obtenerEstadoGastos()
      .then((e) => Boolean(e.fotos))
      .catch(() => false)
      .then((fotos) => {
        conocido = fotos;
        return fotos;
      });
  }
  return pedido;
}

export function useFotosActivas(): boolean {
  const [fotos, setFotos] = useState<boolean>(conocido ?? false);
  useEffect(() => {
    if (conocido !== null) return;
    let vivo = true;
    void pedirUnaVez().then((f) => {
      if (vivo) setFotos(f);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return fotos;
}

export function reiniciarFotosParaTests() {
  pedido = null;
  conocido = null;
}
