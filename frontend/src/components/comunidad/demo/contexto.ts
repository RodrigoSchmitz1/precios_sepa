/* La unica puerta a los datos de Comunidad. La llena ProveedorComunidad. */
import { createContext, useContext } from "react";
import type { Desafio, Ejemplos, Marca, Persona, Publicacion } from "./ejemplos";

/** Un desafio con sus fechas ya resueltas contra el dia de hoy. */
export type DesafioDeHoy = Desafio & {
  faltan: number;
  cierra: string;
  elige: string;
  compraFecha: string | null;
  abierto: boolean;
  participa: boolean;
};

export type Comunidad = {
  marcas: Marca[];
  /** Los abiertos y los cerrados; el recien cargado va primero. */
  desafios: DesafioDeHoy[];
  personas: Persona[];
  yo: Persona & { miCompra: string };
  publicaciones: Publicacion[];
  siguiendo: string[];
  /** Marcas con la campanita apagada. */
  mudas: string[];
  avisos: boolean;
  /** Desafios que ya abrio. */
  vistos: string[];
  gustadas: number[];
  muestraCompra: boolean;
  /** La publicacion recien sumada, hasta que se muestra su confirmacion. */
  recien: number | null;
  /** El desafio que acaba de cargar una marca seguida con avisos. */
  aviso: DesafioDeHoy | null;
  yaCargo: boolean;
  persona: (id: number) => Persona | undefined;
  marca: (id: string) => Marca;
  desafio: (id: string) => DesafioDeHoy | undefined;
  seguir: (marcaId: string) => void;
  avisar: (marcaId: string) => void;
  cambiarAvisos: () => void;
  ver: (desafioId: string) => void;
  gustar: (publicacionId: number) => void;
  cambiarMuestraCompra: () => void;
  sumar: (desafioId: string, titulo: string, video: { link: string; red: Publicacion["red"] }) => void;
  confirmado: () => void;
  cargarDesafio: () => void;
  cerrarAviso: () => void;
};

export const ContextoComunidad = createContext<Comunidad | null>(null);

export function useComunidad(): Comunidad {
  const c = useContext(ContextoComunidad);
  if (!c) throw new Error("useComunidad fuera de ProveedorComunidad");
  return c;
}

export type { Ejemplos };

/** Los abiertos que la persona sigue y todavia no abrio. */
export function sinVer(c: Comunidad): DesafioDeHoy[] {
  return c.desafios.filter((d) => d.abierto && c.siguiendo.includes(d.marcaId) && !c.vistos.includes(d.id));
}
