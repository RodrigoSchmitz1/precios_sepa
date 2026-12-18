/*
  La cache de tablas y tamaños por id_producto (openspec del-ticket-al-plato):
  se pide a la API solo lo que falta, y se descarta si la API trae datos mas
  nuevos. Se llena al guardar un ticket y al entrar a Fitness.
*/
import { useEffect, useState } from "react";
import { nutricionDeProductos } from "../api/client";
import type { InfoDeProducto } from "../types";

const CLAVE = "changuito.nutricion-productos.v1";
export const IDS_POR_PEDIDO = 60;
const MAXIMO_GUARDADOS = 600;

export type CacheDeProductos = { fecha: string | null; productos: Record<string, InfoDeProducto | null> };

export function leerCacheDeProductos(): CacheDeProductos {
  try {
    const datos = JSON.parse(window.localStorage.getItem(CLAVE) ?? "null") as CacheDeProductos | null;
    if (datos && typeof datos.productos === "object" && datos.productos) return datos;
  } catch {
    /* ilegible o sin almacenamiento: se pide de nuevo */
  }
  return { fecha: null, productos: {} };
}

async function pedir(ids: string[]): Promise<CacheDeProductos> {
  const todo: CacheDeProductos = { fecha: null, productos: {} };
  for (let i = 0; i < ids.length; i += IDS_POR_PEDIDO) {
    const tanda = ids.slice(i, i + IDS_POR_PEDIDO);
    const respuesta = await nutricionDeProductos(tanda);
    todo.fecha = respuesta.fecha;
    for (const id of tanda) todo.productos[id] = respuesta.productos[id] ?? null;
  }
  return todo;
}

/** La cache con estos ids. Si la API no contesta, lo que ya habia. */
export async function completarNutricion(ids: string[]): Promise<CacheDeProductos> {
  const antes = leerCacheDeProductos();
  const faltan = ids.filter((id) => !(id in antes.productos));
  if (faltan.length === 0) return antes;
  try {
    let nuevo = await pedir(faltan);
    let base = leerCacheDeProductos();
    if (base.fecha && nuevo.fecha && nuevo.fecha > base.fecha) {
      // Datos mas nuevos: lo guardado ya no vale, se vuelve a pedir tambien lo que se tenia.
      const resto = ids.filter((id) => !(id in nuevo.productos));
      nuevo = { fecha: nuevo.fecha, productos: { ...(await pedir(resto)).productos, ...nuevo.productos } };
      base = { fecha: nuevo.fecha, productos: {} };
    }
    const cache: CacheDeProductos = {
      fecha: nuevo.fecha,
      productos: Object.fromEntries(Object.entries({ ...base.productos, ...nuevo.productos }).slice(-MAXIMO_GUARDADOS)),
    };
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(cache));
    } catch {
      /* sin lugar: sirve para esta visita */
    }
    return cache;
  } catch {
    return antes;
  }
}

/** La cache, completada con `ids`; mientras tanto, lo que ya esta guardado. */
export function useNutricionDeProductos(ids: string[]): CacheDeProductos["productos"] {
  const [cache, setCache] = useState(leerCacheDeProductos);
  const clave = ids.join(",");
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    void completarNutricion(clave.split(",")).then((c) => !cancelado && setCache(c));
    return () => {
      cancelado = true;
    };
  }, [clave]);
  return cache.productos;
}
