/*
  Como se termina la compra (openspec terminar-la-compra): que super conviene
  para retirarla y para que la traigan, con su costo incluido. Ordena con la
  regla de "Donde conviene la compra", sumando el retiro o el envio al costo.
*/
import type { CarritoDelSuper } from "../api/client";
import { cadenasParaLlevar } from "./carritoDelSuper";
import type { OpcionDeCompra } from "./listaEnZona";

export type ModoDeEnvio = "retira" | "traen";

export type SuperConCarrito = { sitio: string; cadena: string; opcion: OpcionDeCompra };

/**
 * Un super por sitio entre los de la zona con carrito: la bandera que mejor
 * queda. `orden` es el de Mi compra (nombres de pantalla); `cadenasZona`, los de
 * SEPA, que son los que entiende la API del carrito.
 */
export function supersConCarrito(orden: OpcionDeCompra[], cadenasZona: string[], pantalla: (cadena: string) => string): SuperConCarrito[] {
  const deZona = new Map<string, { sitio: string; cadena: string }>();
  for (const cadena of cadenasZona) {
    const [conf] = cadenasParaLlevar([cadena]);
    if (conf) deZona.set(pantalla(cadena), conf);
  }
  const vistos = new Set<string>();
  return orden.flatMap((opcion) => {
    const conf = deZona.get(opcion.cadena.cadena);
    if (!conf || vistos.has(conf.sitio)) return [];
    vistos.add(conf.sitio);
    return [{ sitio: conf.sitio, cadena: conf.cadena, opcion }];
  });
}

export type Item = { id_producto: string; cantidad: number };

export type Salida = SuperConCarrito & {
  modo: ModoDeEnvio;
  datos: CarritoDelSuper;
  /** Lo que ahi no se lleva: sin precio en ese super, o que no vende online. */
  faltan: string[];
  /** La compra sola. */
  compra: number;
  /** Retiro o envio; null si el super no lo informa. */
  extra: number | null;
  total: number;
  /** En el retiro, donde. */
  lugar: string | null;
};

/**
 * Los supers que sirven para un modo, del que mas conviene al que menos. Retiro
 * solo si el super lo confirma; envio sin precio va despues de los que lo dicen.
 * `precios`: el precio por unidad de cada producto en cada cadena de pantalla.
 */
export function salidas(
  modo: ModoDeEnvio,
  supers: SuperConCarrito[],
  datosPorSitio: ReadonlyMap<string, CarritoDelSuper>,
  items: Item[],
  precios: (id: string, cadena: string) => number | undefined,
  preferido?: string | null,
): Salida[] {
  const todas = supers.flatMap((s) => {
    const datos = datosPorSitio.get(s.sitio);
    if (!datos?.url || (modo === "retira" && !datos.retiro)) return [];
    const nombre = s.opcion.cadena.cadena;
    const noOnline = new Set([...datos.faltan, ...datos.sin_respuesta]);
    const faltan = items.filter((i) => noOnline.has(i.id_producto) || precios(i.id_producto, nombre) === undefined).map((i) => i.id_producto);
    const fuera = items.filter((i) => noOnline.has(i.id_producto)).reduce((t, i) => t + (precios(i.id_producto, nombre) ?? 0) * i.cantidad, 0);
    const compra = s.opcion.cadena.total - fuera;
    const extra = modo === "retira" ? datos.retiro!.precio : (datos.envio?.precio ?? null);
    return [{ ...s, modo, datos, faltan, compra, extra, total: compra + (extra ?? 0), lugar: modo === "retira" ? datos.retiro!.lugar : null }];
  });
  todas.sort(
    (a, b) =>
      Number(a.opcion.fuera) - Number(b.opcion.fuera) ||
      Number(a.extra === null) - Number(b.extra === null) ||
      a.opcion.costo + (a.extra ?? 0) - (b.opcion.costo + (b.extra ?? 0)) ||
      a.sitio.localeCompare(b.sitio),
  );
  // El que la persona eligio antes en Mi compra viene primero, si sirve.
  const elegida = todas.findIndex((s) => s.opcion.cadena.cadena === preferido);
  if (elegida > 0) todas.unshift(...todas.splice(elegida, 1));
  return todas;
}
