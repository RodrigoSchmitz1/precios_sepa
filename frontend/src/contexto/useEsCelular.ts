import { useSyncExternalStore } from "react";

/* Si la pantalla es de celular (menos que el "sm" de Tailwind). Sin matchMedia, no lo es. */
const CONSULTA = "(max-width: 639px)";
const consulta = () => (typeof window.matchMedia === "function" ? window.matchMedia(CONSULTA) : null);

function suscribir(avisar: () => void) {
  const m = consulta();
  m?.addEventListener?.("change", avisar);
  return () => m?.removeEventListener?.("change", avisar);
}

export function useEsCelular(): boolean {
  return useSyncExternalStore(suscribir, () => consulta()?.matches ?? false, () => false);
}
