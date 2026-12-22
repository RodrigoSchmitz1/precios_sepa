import type { CanastaPorCadena, TotalCadenaLista } from "../types";

/*
  La cifra con la que abre la portada (openspec portada-del-ahorro). Una sola
  regla, en este orden: lo que ahorraste en el mes; si no, lo que podes ahorrar
  esta semana en tu zona (tu lista o, sin lista, la canasta basica); si no se
  puede comparar, ninguna cifra.

  Mide la cadena MAS BARATA contra la MAS CARA de la zona (decision de Rodrigo,
  19-12), no contra la siguiente como la comparacion de Mi compra.
*/

/** La canasta del INDEC es mensual, para un adulto. */
export const SEMANAS_POR_MES = 4.3;

export type CifraDeAhorro =
  | { tipo: "ahorraste"; monto: number }
  | {
      tipo: "podes";
      base: "lista" | "canasta";
      monto: number;
      barata: { cadena: string; total: number };
      cara: { cadena: string; total: number };
      /** Con la canasta: cuantas categorias entran (las que venden todas), si faltan. */
      categorias?: { comparadas: number; total: number };
    }
  | { tipo: "sin_zona" }
  | { tipo: "cargando" }
  | { tipo: "sin_cifra" };

type Total = Pick<TotalCadenaLista, "cadena" | "total">;

export function cifraDeAhorro(d: {
  ahorroDelMes: number;
  /** false mientras no se sabe si hay zona guardada. */
  zonaSabida: boolean;
  /** Cadenas cerca de la zona, o null sin zona. */
  cadenasZona: string[] | null;
  hayLista: boolean;
  /** Cadenas de la zona con toda la lista; null mientras llega; [] si no hay. */
  completas: Total[] | null;
  /** La cadena que conviene en Mi compra: de ahi parte la cuenta con lista. */
  conviene?: string;
  /** La canasta de la zona; undefined mientras llega; null si no hay. */
  canasta: CanastaPorCadena | null | undefined;
}): CifraDeAhorro {
  if (d.ahorroDelMes >= 1) return { tipo: "ahorraste", monto: d.ahorroDelMes };
  if (!d.zonaSabida) return { tipo: "cargando" };
  if (d.cadenasZona === null) return { tipo: "sin_zona" };
  if (d.cadenasZona.length < 2) return { tipo: "sin_cifra" };

  if (d.hayLista) {
    if (d.completas === null) return { tipo: "cargando" };
    return comparar("lista", d.completas, 1, d.conviene);
  }
  if (d.canasta === undefined) return { tipo: "cargando" };
  // Con precios del pais no se puede decir "en tu zona".
  if (d.canasta === null || d.canasta.ambito !== "zona") return { tipo: "sin_cifra" };
  const cifra = comparar("canasta", d.canasta.cadenas, SEMANAS_POR_MES);
  const comparadas = d.canasta.categorias_comparadas.length;
  return cifra.tipo === "podes" && comparadas < d.canasta.total_categorias
    ? { ...cifra, categorias: { comparadas, total: d.canasta.total_categorias } }
    : cifra;
}

function comparar(base: "lista" | "canasta", totales: Total[], divisor: number, conviene?: string): CifraDeAhorro {
  const orden = [...totales].sort((a, b) => a.total - b.total || a.cadena.localeCompare(b.cadena));
  if (orden.length < 2) return { tipo: "sin_cifra" };
  const enLaSemana = (t: Total) => ({ cadena: t.cadena, total: Math.round(t.total / divisor) });
  const barata = enLaSemana(orden.find((t) => t.cadena === conviene) ?? orden[0]);
  const cara = enLaSemana(orden[orden.length - 1]);
  const monto = cara.total - barata.total;
  return monto >= 1 ? { tipo: "podes", base, monto, barata, cara } : { tipo: "sin_cifra" };
}
