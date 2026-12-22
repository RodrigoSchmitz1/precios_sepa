/*
  Mientras esta la bienvenida (openspec inicio-con-promos-destacadas), Layout y la
  barra de abajo, que viven fuera de la portada, tienen que saberlo:
  - "puesta": la bienvenida esta en la pagina; los avisos de arriba esperan.
  - "tapa": se la esta mirando; el encabezado y la barra se ocultan.
*/
import { useSyncExternalStore } from "react";

export type Bienvenida = "no" | "tapa" | "puesta";

let estado: Bienvenida = "no";
const oyentes = new Set<() => void>();

export function marcarBienvenida(nuevo: Bienvenida): void {
  if (estado === nuevo) return;
  estado = nuevo;
  oyentes.forEach((avisar) => avisar());
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar);
  return () => void oyentes.delete(avisar);
};

export const useBienvenida = (): Bienvenida => useSyncExternalStore(suscribir, () => estado, () => "no");
