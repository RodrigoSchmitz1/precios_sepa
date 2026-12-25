/*
  Las marcas de Comunidad (openspec comunidad-con-marcas-reales). Lo que lleva
  zona, marcas seguidas o compras va en el cuerpo: la direccion queda en los
  registros. Vive aparte de client.ts para descargarse con la seccion.
*/
import type { PromoCerca } from "../types";
import { conNombresDeCadena, nombreCadena } from "../utils/nombres";
import type { Zona } from "../utils/zona";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

export type Marca = { id: string; nombre: string; rubro: string | null; producto: string; pedible: boolean };
export type Listado = { rubros: string[]; marcas: Marca[]; pared: string[]; porId: Map<string, Marca> };
export type ProductoDeMarca = { id_producto: string; nombre: string; precios: [cadena: string, precio: number][] };
export type PaginaDeMarca = Marca & { total: number; productos: ProductoDeMarca[] };
export type OfertasDeMarca = { ofertas: number; mejor: PromoCerca & { nombre: string } };
export type Ofertas = {
  radio_km: number;
  cuantas?: Record<string, number>;
  marcas?: Record<string, OfertasDeMarca>;
  lista?: OfertasDeMarca["mejor"][];
};
type Punto = Pick<Zona, "latitud" | "longitud">;

const enviar = (ruta: string, cuerpo: unknown) =>
  fetch(`${API_BASE}${ruta}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });

async function leer<T>(respuesta: Response): Promise<T> {
  if (!respuesta.ok) throw new Error(`Error al traer las marcas (${respuesta.status})`);
  return conNombresDeCadena((await respuesta.json()) as T);
}

type ListadoCrudo = { rubros: string[]; marcas: [string, string, number | null, string, 0 | 1][]; pared: string[] };

let listado: Promise<Listado> | null = null;
let ultimo: Listado | null = null;

export const listadoYa = () => ultimo;

/** Todas las marcas, una vez por visita (el navegador revalida con ETag). */
export function obtenerMarcas(): Promise<Listado> {
  listado ??= fetch(`${API_BASE}/marcas`)
    .then((r) => leer<ListadoCrudo>(r))
    .then((d) => {
      const marcas = d.marcas.map(([id, nombre, rubro, producto, pedible]) => ({
        id, nombre, producto, pedible: pedible === 1, rubro: rubro === null ? null : d.rubros[rubro],
      }));
      ultimo = { rubros: d.rubros, marcas, pared: d.pared, porId: new Map(marcas.map((m) => [m.id, m])) };
      return ultimo;
    })
    .catch((e) => {
      listado = null;
      throw e;
    });
  return listado;
}

/** Para los tests. */
export function olvidarMarcas() {
  listado = null;
  ultimo = null;
}

/** null: esa marca no esta en los precios de hoy. */
export async function obtenerMarca(id: string): Promise<PaginaDeMarca | null> {
  const respuesta = await fetch(`${API_BASE}/marcas/${encodeURIComponent(id)}`);
  if (respuesta.status === 404 || respuesta.status === 422) return null;
  const pagina = await leer<PaginaDeMarca>(respuesta);
  return {
    ...pagina,
    productos: pagina.productos.map((p) => ({ ...p, precios: p.precios.map(([c, precio]) => [nombreCadena(c), precio]) })),
  };
}

export async function ofertasDeMarcas(zona: Punto, marcas?: string[]): Promise<Ofertas> {
  return leer<Ofertas>(await enviar("/marcas/ofertas", { latitud: zona.latitud, longitud: zona.longitud, ...(marcas && { marcas }) }));
}

export async function marcasDeProductos(codigos: string[]): Promise<Record<string, string>> {
  return (await leer<{ marcas: Record<string, string> }>(await enviar("/marcas/de-productos", { codigos: codigos.slice(0, 30) }))).marcas;
}

export async function mandarPedido(marca: string, numero: string, sacar: boolean): Promise<"ok" | "rechazado" | "despues"> {
  try {
    const respuesta = await enviar("/marcas/pedido", { marca, numero, sacar });
    if (respuesta.ok) return "ok";
    return respuesta.status === 404 || respuesta.status === 422 ? "rechazado" : "despues";
  } catch {
    return "despues";
  }
}
