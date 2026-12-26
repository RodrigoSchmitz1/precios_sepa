import { createContext, useContext } from "react";

export type Aviso = {
  texto: string;
  deshacer?: () => void;
  /** Otro boton en el aviso ("Corregir"). */
  accion?: { texto: string; hacer: () => void };
};

/*
  Dictar y anotar desde cualquier pantalla (openspec terminar-la-compra): lo
  provee ProveedorAnotador en el Layout, que tambien muestra el aviso.
*/
export type Anotador = {
  dictar: () => void;
  /** Anota un texto escrito o dictado, con "Deshacer". */
  anotar: (texto: string, dictado: boolean) => Promise<boolean>;
  anotando: boolean;
  avisar: (a: Aviso) => void;
  /** Abre "Corregir" para un gasto con total estimado. */
  corregir: (idGasto: string) => void;
};

export const ContextoAnotador = createContext<Anotador>({
  dictar: () => {},
  anotar: () => Promise.resolve(false),
  anotando: false,
  avisar: () => {},
  corregir: () => {},
});

export const useAnotador = () => useContext(ContextoAnotador);
