/*
  El punto de Comunidad: hay una oferta nueva de una marca seguida. Va en la
  primera descarga (lo mira la barra), asi que es solo esto.
*/
import { useSyncExternalStore } from "react";

let hay = false;
const oyentes = new Set<() => void>();

export function ponerPunto(si: boolean) {
  if (si === hay) return;
  hay = si;
  oyentes.forEach((f) => f());
}

export const usePunto = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => hay,
  );
