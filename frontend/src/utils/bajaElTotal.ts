/*
  "Bajá el total" (openspec terminar-la-compra): cambios por otra marca del
  mismo producto y tamaño en el super donde se compra. La API dice cuales son
  parecidos; aca se decide cuales se ofrecen.
*/
import type { ProductoConParecidos } from "../api/client";

export const AHORRO_MINIMO_PESOS = 200;
export const AHORRO_MINIMO_PCT = 5;
export const MAXIMO_CAMBIOS = 5;

export type Cambio = {
  id_producto: string;
  por: { id_producto: string; nombre: string; marca: string | null; categoria: string | null };
  cantidad: number;
  /** Cuanto menos sale, por toda la cantidad. */
  ahorro: number;
};

/**
 * Los cambios que se ofrecen, de mayor a menor. `superDe` es donde se compra cada
 * producto (en dos, puede no ser el mismo). Fuera: lo destildado antes y los
 * parecidos que ya estan en la lista.
 */
export function cambiosPosibles(
  items: { id_producto: string; cantidad: number }[],
  parecidos: ProductoConParecidos[],
  superDe: (id: string) => string | null,
  destildados: ReadonlySet<string>,
): Cambio[] {
  const porId = new Map(parecidos.map((p) => [p.id_producto, p]));
  const enLista = new Set(items.map((i) => i.id_producto));
  const usados = new Set<string>();
  const cambios = items.flatMap((item) => {
    const cadena = superDe(item.id_producto);
    const datos = porId.get(item.id_producto);
    const hoy = cadena ? datos?.precios[cadena] : undefined;
    if (!cadena || !datos || hoy === undefined || destildados.has(item.id_producto)) return [];
    const mejor = datos.parecidos
      .filter((p) => !enLista.has(p.id_producto) && !usados.has(p.id_producto))
      .flatMap((p) => {
        const precio = p.precios[cadena];
        const menos = precio === undefined ? 0 : hoy - precio;
        return menos >= AHORRO_MINIMO_PESOS && menos >= (hoy * AHORRO_MINIMO_PCT) / 100 ? [{ p, menos }] : [];
      })
      .sort((a, b) => b.menos - a.menos)[0];
    if (!mejor) return [];
    usados.add(mejor.p.id_producto);
    const { id_producto, nombre, marca, categoria } = mejor.p;
    return [{ id_producto: item.id_producto, por: { id_producto, nombre, marca, categoria }, cantidad: item.cantidad, ahorro: mejor.menos * item.cantidad }];
  });
  return cambios.sort((a, b) => b.ahorro - a.ahorro).slice(0, MAXIMO_CAMBIOS);
}

const CLAVE = "changuito.compra.sin-cambiar.v1";

/** Lo que la persona destildo: no se vuelve a ofrecer en esta compra. */
export function leerDestildados(): Set<string> {
  try {
    const datos: unknown = JSON.parse(window.localStorage.getItem(CLAVE) ?? "[]");
    return new Set(Array.isArray(datos) ? datos.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function guardarDestildados(ids: Set<string>): void {
  try {
    if (ids.size === 0) window.localStorage.removeItem(CLAVE);
    else window.localStorage.setItem(CLAVE, JSON.stringify([...ids].slice(-100)));
  } catch {
    // sin persistencia, vuelven a ofrecerse
  }
}
