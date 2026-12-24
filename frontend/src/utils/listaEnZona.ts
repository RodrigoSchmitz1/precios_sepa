import type { PromoBancaria, ResultadoLista, TotalCadenaLista } from "../types";
import { cifraConTarjeta, type CifraConTarjeta, type TopeRestanteDe } from "./promosBancarias";
import type { Tarjetas } from "./promosBancarias";
import { DIFERENCIA_CASI_IGUAL_PCT } from "./titularProducto";

/*
  Tu lista con zona (openspec/changes/lista-en-tu-zona, spec mismo-producto).

  Con Lomas de Zamora elegida, Tu lista decia "ahorras 11%" contra la
  Cooperativa Obrera, que no tiene sucursal ahi. Con zona, el titular y "Con
  todos tus productos" salen del bloque "zona" de la API, que cuenta solo las
  cadenas de la zona. Las del resto del pais van aparte, sin ahorro.
*/

export type VistaLista = {
  /** "pais": sin zona, o con zona pero sin ningun producto que se consiga ahi. */
  alcance: "pais" | "zona";
  /** Con zona elegida y ningun producto de la lista vendido en ella. */
  nadaEnZona: boolean;
  completas: TotalCadenaLista[];
  incompletas: TotalCadenaLista[];
  combinando: number;
  /** Con zona: las cadenas sin sucursal en la zona, del resultado nacional. */
  otras: TotalCadenaLista[];
  /** Con zona: los productos que no vende ninguna cadena de la zona. */
  noEnZona: string[];
};

/**
 * Que comparar en Tu lista. `cadenasZona` son los nombres como se muestran
 * (cadenasVisibles), los mismos que trae el resultado.
 */
export function vistaDeLista(r: ResultadoLista, cadenasZona: Set<string> | null): VistaLista {
  const nacional = {
    completas: r.cadenas.filter((c) => c.completa),
    incompletas: r.cadenas.filter((c) => !c.completa),
    combinando: r.combinando_cadenas,
  };
  const zona = r.zona;
  if (!cadenasZona || !zona || r.productos.length === 0) {
    return { alcance: "pais", nadaEnZona: false, ...nacional, otras: [], noEnZona: [] };
  }
  if (zona.cadenas.length === 0) {
    return { alcance: "pais", nadaEnZona: true, ...nacional, otras: [], noEnZona: zona.no_en_zona };
  }
  return {
    alcance: "zona",
    nadaEnZona: false,
    completas: zona.cadenas.filter((c) => c.completa),
    incompletas: zona.cadenas.filter((c) => !c.completa),
    combinando: zona.combinando_cadenas,
    otras: r.cadenas.filter((c) => !cadenasZona.has(c.cadena)),
    noEnZona: zona.no_en_zona,
  };
}

/** Cuantos productos entran en la comparacion: con zona, los que se consiguen ahi. */
export function productosComparados(r: ResultadoLista, vista: VistaLista): number {
  return vista.alcance === "zona" ? r.productos.length - vista.noEnZona.length : r.productos.length;
}

/**
 * Como titular la comparacion entre la mas barata y la mas cara de la lista
 * (openspec lista-casi-lo-mismo). Debajo del 5% es "casi lo mismo", con el
 * mismo umbral que el detalle del producto: "ahorras $ 212 (2%)" en verde
 * presentaba como ahorro una diferencia que esta en el ruido de la mediana.
 */
export function comparacionDeLista(
  barata: { total: number } | undefined,
  cara: { total: number } | undefined
): "sin_comparacion" | "casi_igual" | "ahorro" {
  if (!barata || !cara || barata === cara || cara.total <= barata.total) return "sin_comparacion";
  return ((cara.total - barata.total) / barata.total) * 100 < DIFERENCIA_CASI_IGUAL_PCT ? "casi_igual" : "ahorro";
}

/** Cuantos productos le pueden faltar a una cadena para competir: 1, o el 10 % en listas de mas de 10. */
export const TOPE_DE_FALTANTES = 1;
export const TOPE_DE_FALTANTES_PCT = 10;
export const topeDeFaltantes = (productos: number) =>
  productos > 10 ? Math.max(TOPE_DE_FALTANTES, Math.floor((productos * TOPE_DE_FALTANTES_PCT) / 100)) : TOPE_DE_FALTANTES;

export type ProductoCotizado = Pick<ResultadoLista["productos"][number], "id_producto" | "cantidad" | "precios">;

export type DatosDeLista = { productos: ProductoCotizado[]; noEnZona: string[] };

export type OpcionDeCompra = {
  cadena: TotalCadenaLista;
  /** Lo que no vende y otra cadena de la zona si. */
  faltan: string[];
  /** Lo que costaria conseguir eso en la cadena mas barata que lo tiene. */
  relleno: number;
  /** total + relleno: con esto se ordena, asi faltar no abarata. */
  costo: number;
  /** Le faltan mas productos que el tope: va despues de las demas. */
  fuera: boolean;
};

export type TotalComparable = { cadena: string; total: number };

export type CifraDeLista = {
  /** La cadena que conviene. Su total suma solo lo que tiene. */
  barata: TotalCadenaLista;
  faltan: string[];
  /** La siguiente mas cara con los mismos productos, con su total de esos productos. */
  siguiente: TotalComparable | undefined;
  /** Cuanto mas sale en la siguiente (0 sin siguiente). */
  diferencia: number;
  comparacion: ReturnType<typeof comparacionDeLista>;
  /** Las cadenas que tienen todos los productos de la que conviene, con el total de esos, ella primero. */
  mismos: TotalComparable[];
  /** Todas las cadenas, de la que mas conviene a la que menos. */
  orden: OpcionDeCompra[];
};

/**
 * Ordena las cadenas por lo que cuesta completar la compra (openspec
 * mi-compra-con-buscar). Sin `datos` solo se comparan las que tienen todo.
 */
export function ordenarCadenas(cadenas: TotalCadenaLista[], datos?: DatosDeLista): OpcionDeCompra[] {
  const sinDatos = !datos || datos.productos.some((p) => !p.precios);
  const noEnZona = new Set(datos?.noEnZona ?? []);
  const productos = datos?.productos.filter((p) => !noEnZona.has(p.id_producto)) ?? [];
  const enLaZona = cadenas.map((c) => c.cadena);
  const masBarato = new Map<string, number>();
  for (const p of productos) {
    const precios = enLaZona.map((c) => p.precios?.[c]).filter((x): x is number => x !== undefined);
    if (precios.length > 0) masBarato.set(p.id_producto, Math.min(...precios) * p.cantidad);
  }
  const tope = topeDeFaltantes(productos.length);
  return cadenas
    .filter((c) => c.productos_con_precio > 0 && (c.completa || !sinDatos))
    .map((cadena) => {
      const faltan = cadena.faltan.filter((id) => !noEnZona.has(id) && !cadena.completa);
      const relleno = faltan.reduce((suma, id) => suma + (masBarato.get(id) ?? 0), 0);
      return { cadena, faltan, relleno, costo: cadena.total + relleno, fuera: faltan.length > tope };
    })
    .sort((a, b) => Number(a.fuera) - Number(b.fuera) || a.costo - b.costo || a.cadena.total - b.cadena.total || a.cadena.cadena.localeCompare(b.cadena.cadena));
}

/**
 * Las otras cadenas que tienen todo lo que tiene `base`, con el total de esos
 * mismos productos, de la mas barata a la mas cara.
 */
export function conLosMismos(base: OpcionDeCompra, orden: OpcionDeCompra[], datos?: DatosDeLista): TotalComparable[] {
  const faltanEnBase = new Set(base.faltan);
  const precios = new Map((datos?.productos ?? []).map((p) => [p.id_producto, p]));
  return orden
    .filter((o) => o !== base && o.faltan.every((id) => faltanEnBase.has(id)))
    .map((o) => {
      // Lo que esta tiene y a la base le falta, no se cuenta.
      const deMas = base.faltan
        .filter((id) => !o.faltan.includes(id))
        .reduce((suma, id) => suma + (precios.get(id)?.precios?.[o.cadena.cadena] ?? 0) * (precios.get(id)?.cantidad ?? 0), 0);
      return { cadena: o.cadena.cadena, total: o.cadena.total - deMas };
    })
    .sort((a, b) => a.total - b.total || a.cadena.localeCompare(b.cadena));
}

/**
 * La cifra de tu compra: la cadena que conviene contra la SIGUIENTE con los
 * mismos productos, no contra la mas cara. La portada, Mi compra y el texto para
 * compartir dicen lo mismo porque leen de aca. Medir contra la mas cara inflaba
 * el ahorro con cadenas que nadie elegiria.
 */
export function cifraDeLista(cadenas: TotalCadenaLista[], datos?: DatosDeLista): CifraDeLista | null {
  const orden = ordenarCadenas(cadenas, datos);
  const [mejor] = orden;
  if (!mejor) return null;
  const barata = mejor.cadena;
  const otras = conLosMismos(mejor, orden, datos);
  const siguiente = otras.find((o) => o.total >= barata.total);
  return {
    barata,
    faltan: mejor.faltan,
    siguiente,
    diferencia: siguiente ? Math.max(0, siguiente.total - barata.total) : 0,
    comparacion: comparacionDeLista(barata, siguiente),
    mismos: [{ cadena: barata.cadena, total: barata.total }, ...otras],
    orden,
  };
}

/**
 * Con tus tarjetas: la mejor promo de hoy entre las cadenas que compiten. Gana
 * solo si, contando lo que ahi falta, no cuesta mas que la que conviene.
 */
export function conTusTarjetas(
  cifra: CifraDeLista,
  promosDeHoy: PromoBancaria[],
  tarjetas: Tarjetas,
  topeRestante?: TopeRestanteDe,
): { con: CifraConTarjeta; opcion: OpcionDeCompra } | null {
  const compiten = cifra.orden.filter((o) => !o.fuera);
  const con = cifraConTarjeta((compiten.length ? compiten : cifra.orden).map((o) => o.cadena), promosDeHoy, tarjetas, topeRestante);
  if (!con?.conTarjeta) return null;
  const opcion = cifra.orden.find((o) => o.cadena.cadena === con.mejor.cadena.cadena);
  return opcion && con.mejor.final + opcion.relleno <= cifra.orden[0].costo ? { con: { ...con, sinPromo: cifra.barata }, opcion } : null;
}

/** La cifra de una vista: con sus productos, asi compiten las cadenas a las que les falta poco. */
export function cifraDeVista(r: ResultadoLista, vista: VistaLista): CifraDeLista | null {
  return cifraDeLista([...vista.completas, ...vista.incompletas], { productos: r.productos, noEnZona: vista.noEnZona });
}
