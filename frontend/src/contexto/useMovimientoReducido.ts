import { useSyncExternalStore } from "react";

/*
  Si el sistema pide reducir el movimiento (openspec gastos-y-tarjeta-con-otra-cara):
  las pantallas personales muestran cifras y graficos ya en su valor final.
*/
const CONSULTA = "(prefers-reduced-motion: reduce)";
const consulta = () => (typeof window.matchMedia === "function" ? window.matchMedia(CONSULTA) : null);

function suscribir(avisar: () => void) {
  const m = consulta();
  m?.addEventListener?.("change", avisar);
  return () => m?.removeEventListener?.("change", avisar);
}

export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(suscribir, () => consulta()?.matches ?? false, () => false);
}
