import { createContext, useContext } from "react";

/*
  La sincronizacion de la cuenta, para toda la app (openspec
  lista-compartida-en-vivo). La arma ProveedorSincronizar adentro del Layout.
  Sin proveedor queda apagada.
*/
export const ESPERA_DESPUES_DE_CAMBIO_MS = 2000;
export const CADA_MS = 60_000;
/** Con Tu lista a la vista: en el super, lo que tacho el otro llega enseguida. */
export const CADA_EN_LA_LISTA_MS = 10_000;

export type EstadoSync = {
  /** Un aviso para mostrar: salir del hogar, un tope o un error. */
  aviso: string | null;
  /** Gastos cargados que todavia no llegaron al servidor. */
  sinSubir: number;
  /** Avisa que hubo un cambio: sincroniza en 2 s. */
  cambio: () => void;
  cerrarAviso: () => void;
  /** Lo que cambio en la lista del hogar; n distingue dos avisos iguales. */
  avisoLista: { texto: string; n: number } | null;
  cerrarAvisoLista: () => void;
};

export const ContextoSincronizar = createContext<EstadoSync>({
  aviso: null,
  sinSubir: 0,
  cambio: () => undefined,
  cerrarAviso: () => undefined,
  avisoLista: null,
  cerrarAvisoLista: () => undefined,
});

export function useSincronizar(): EstadoSync {
  return useContext(ContextoSincronizar);
}
