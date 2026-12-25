/*
  Las pantallas apiladas de Comunidad. La principal queda montada abajo; cada
  direccion de adentro es una pantalla encima. Sin React. La usan la seccion
  real y la demostracion, cada una con sus direcciones.
*/

export type Entrada<R> = {
  key: string;
  ruta: R;
  /** La direccion con la que se entro a la seccion: "Volver" no puede usar el historial. */
  directa: boolean;
  /** Se esta cerrando. */
  saliendo: boolean;
  /** Lo que se habia tocado, para devolverle el foco y crecer desde ahi. */
  desde: HTMLElement | null;
};

/**
 * La pila despues de cambiar de direccion. Volver deja la pantalla de arriba
 * marcada como saliendo, para que se anime; las demas que sobren se sacan.
 */
export function siguientePila<R>(
  pila: readonly Entrada<R>[],
  cambio: { key: string; ruta: R | "principal"; reemplaza: boolean; desde: HTMLElement | null; primera: boolean },
): Entrada<R>[] {
  const vivas = pila.filter((e) => !e.saliendo);
  const cerrar = (desdeIndice: number): Entrada<R>[] => {
    const arriba = vivas.slice(desdeIndice).at(-1);
    return arriba ? [...vivas.slice(0, desdeIndice), { ...arriba, saliendo: true }] : vivas.slice(0, desdeIndice);
  };
  const { key, ruta, reemplaza, desde, primera } = cambio;
  if (ruta === "principal") return cerrar(0);
  const conocida = vivas.findIndex((e) => e.key === key);
  if (conocida >= 0) return cerrar(conocida + 1);
  const entrada: Entrada<R> = { key, ruta, desde, directa: primera, saliendo: false };
  if (reemplaza) return [...vivas.slice(0, -1), { ...entrada, directa: vivas.at(-1)?.directa ?? primera }];
  return [...vivas, entrada];
}
