/*
  Los pasos cortos (crear un viaje, elegir quien sos, una invitacion) van sin
  barra ni pie en el celular, como "En el super" (openspec cuentas-compartidas-
  con-estilo-nuevo, decision 19). La pantalla lo pide y el Layout lo lee.
*/
import { useLayoutEffect, useSyncExternalStore } from "react";

let pedidos = 0;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());
const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => void oyentes.delete(o);
};

export function useSinBarra(activo = true): void {
  useLayoutEffect(() => {
    if (!activo) return;
    pedidos++;
    avisar();
    return () => {
      pedidos--;
      avisar();
    };
  }, [activo]);
}

export const useHayPantallaSola = (): boolean => useSyncExternalStore(suscribir, () => pedidos > 0, () => false);
