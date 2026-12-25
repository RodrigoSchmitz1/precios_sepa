/* Las ofertas cerca, por zona. Sin zona no se pide nada. */
import { useEffect, useState } from "react";
import { ofertasDeMarcas, type Ofertas, type OfertasDeMarca } from "../../api/marcas";
import type { Zona } from "../../utils/zona";

/** El resultado de pedir algo por `llave`; con la llave en null no se pide. */
function usePedido<T>(llave: string | null, pedir: () => Promise<T>) {
  const [intento, setIntento] = useState(0);
  const [llego, setLlego] = useState<{ llave: string; datos: T | null } | null>(null);
  const clave = llave === null ? null : `${llave}#${intento}`;
  useEffect(() => {
    if (clave === null) return;
    let vigente = true;
    pedir()
      .then((datos) => vigente && setLlego({ llave: clave, datos }))
      .catch(() => vigente && setLlego({ llave: clave, datos: null }));
    return () => {
      vigente = false;
    };
    // La llave resume lo que se pide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  const actual = llego && llego.llave === clave ? llego : null;
  return { datos: actual?.datos ?? null, error: actual !== null && actual.datos === null, reintentar: () => setIntento((n) => n + 1) };
}

const enZona = (z: Zona) => `${z.latitud},${z.longitud}`;
const SIN: Record<string, number> = {};

export function useCuantas(zona: Zona | null): Record<string, number> {
  return usePedido<Ofertas>(zona && enZona(zona), () => ofertasDeMarcas(zona!)).datos?.cuantas ?? SIN;
}

export function useOfertasSeguidas(zona: Zona | null, ids: string[]) {
  const llave = zona && `${enZona(zona)}|${[...ids].sort().join()}`;
  return usePedido<Record<string, OfertasDeMarca>>(llave, async () => (ids.length ? ((await ofertasDeMarcas(zona!, ids)).marcas ?? {}) : {}));
}

export function useOfertasDeUna(zona: Zona | null, id: string) {
  return usePedido<Ofertas>(zona && `${enZona(zona)}|${id}`, () => ofertasDeMarcas(zona!, [id]));
}
