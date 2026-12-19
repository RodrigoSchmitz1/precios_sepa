import { useCallback, useEffect, useMemo, useState } from "react";
import { obtenerCortes, obtenerFrutasYVerduras, obtenerPlatos, obtenerPreciosDeReferencia } from "../../api/client";
import type { Dias } from "../../utils/comidasGuardadas";
import type { Metas } from "../../utils/comidas";
import { EVENTO_COMIDAS_REMOTAS } from "../../utils/comidasPendientes";
import { EVENTO_AYUDANTE, guardarAyudante, leerAyudante, type EstadoAyudante } from "../../utils/ayudante/almacen";
import type { Bases } from "../../utils/ayudante/bases";
import type { Ctx } from "../../utils/ayudante/contexto";
import { construirCtx, EVENTO_ANOTADO } from "../../utils/ayudante/desdeAlmacen";
import type { PreciosDeReferencia } from "../../utils/ayudante/precios";

/*
  Las bases y los precios de referencia se bajan una sola vez por visita y se
  comparten entre el globo, el panel y el foco. Sin las bases el ayudante no
  aparece: Fitness anda igual.
*/

type Datos = { bases: Bases; referencia: PreciosDeReferencia | null };
let promesa: Promise<Datos | null> | null = null;

/** Lo que no llega (o no se puede pedir) se reemplaza por `vacio`: el ayudante anda con lo que haya. */
function sinFallar<T>(pedir: () => Promise<T>, vacio: T): Promise<T> {
  try {
    return pedir().catch(() => vacio);
  } catch {
    return Promise.resolve(vacio);
  }
}

function cargar(): Promise<Datos | null> {
  promesa ??= Promise.all([obtenerCortes(), sinFallar(obtenerFrutasYVerduras, null), sinFallar(obtenerPlatos, []), sinFallar(obtenerPreciosDeReferencia, null)])
    .then(([cortes, frescos, platos, referencia]) => ({ bases: { cortes: cortes.cortes, frescos: [...(frescos?.alimentos ?? []), ...platos] }, referencia }))
    .catch(() => {
      promesa = null;
      return null;
    });
  return promesa;
}

export function useDatosDelAyudante(): Datos | null {
  const [datos, setDatos] = useState<Datos | null>(null);
  useEffect(() => {
    let cancelado = false;
    cargar().then((d) => !cancelado && setDatos(d));
    return () => {
      cancelado = true;
    };
  }, []);
  return datos;
}

export function useEstadoAyudante(): [EstadoAyudante, (cambiar: (e: EstadoAyudante) => EstadoAyudante) => void] {
  const [estado, setEstado] = useState(leerAyudante);
  useEffect(() => {
    const releer = () => setEstado(leerAyudante());
    window.addEventListener(EVENTO_AYUDANTE, releer);
    return () => window.removeEventListener(EVENTO_AYUDANTE, releer);
  }, []);
  const cambiar = useCallback((f: (e: EstadoAyudante) => EstadoAyudante) => {
    guardarAyudante(f(leerAyudante()));
  }, []);
  return [estado, cambiar];
}

/** El ctx del ayudante, vuelto a armar cuando cambia lo que el usuario anota. null hasta que llegan las bases. */
export function useCtx(otros?: { dias?: Dias; metas?: Metas }): Ctx | null {
  const datos = useDatosDelAyudante();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const subir = () => setVersion((v) => v + 1);
    for (const e of [EVENTO_COMIDAS_REMOTAS, EVENTO_AYUDANTE, EVENTO_ANOTADO]) window.addEventListener(e, subir);
    return () => {
      for (const e of [EVENTO_COMIDAS_REMOTAS, EVENTO_AYUDANTE, EVENTO_ANOTADO]) window.removeEventListener(e, subir);
    };
  }, []);
  const dias = otros?.dias;
  const metas = otros?.metas;
  // version fuerza a releer el telefono aunque dias y metas no cambien.
  return useMemo(() => (datos && version >= 0 ? construirCtx(datos.bases, datos.referencia, { dias, metas }) : null), [datos, version, dias, metas]);
}
