/* Los tipos de marioneta.js, copiado tal cual de docs/maquetas/fitness-estilo. */

export type Placa = { id: string; nombre: string; kcal: number; color: string; tinta: string };

export type Escena = {
  soltar: () => void;
  cargar: (placas: Placa[]) => void;
  hacer: (id: string) => void;
  alAzar: () => void;
  /** El gesto de felicitar: la coneja manda un corazon, el gorila hace un mortal hacia atras. */
  felicitar: () => void;
  levantar: (si: boolean) => void;
  arriba: () => boolean;
  /** El punto del primer disco, en % de la caja: de ahi sale la ola de color. */
  origen: () => [number, number];
  ver: (id: string, t: number) => void;
};

export const GESTOS: Record<string, { nombre: string; solo?: "gorila" | "coneja"; piso?: number; dura: number }>;
export function gestosDe(quien: "gorila" | "coneja"): [string, string][];
export function crearAyudante(caja: HTMLElement, opc?: { quien?: "gorila" | "coneja"; alto?: number; alTocar?: () => void; sinAzar?: boolean }): Promise<Escena | null>;
