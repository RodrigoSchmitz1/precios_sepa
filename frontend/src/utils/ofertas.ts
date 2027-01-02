/*
  La pantalla de Ofertas del celular (openspec ofertas-en-una-pantalla): textos y
  lo que se recuerda mientras dura la visita. Las gondolas y sus rubros los
  define la API (mapa_promos.GONDOLAS).
*/
import type { Oferta, PromoBancaria, SucursalConOfertas } from "../types";
import { formatearPesos } from "./formato";
import { nombreLegible } from "./texto";
import { direccionPromo } from "./promosCerca";
import { diaDeLaSemana, promosDelDia, type Tarjetas } from "./promosBancarias";

/** El nombre corto de un super para las pestañas: "Market (Carrefour)" es "Market". */
export function nombreCorto(cadena: string): string {
  if (cadena === "Cooperativa Obrera") return "Coope";
  return cadena.replace(/ \((?!mayorista)[^)]*\)$/, "");
}

/** "200 m" o "1,5 km". */
export function textoDistancia(km: number): string {
  if (km < 0.95) return `${Math.max(1, Math.round(km * 10)) * 100} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

export function direccionSucursal(s: SucursalConOfertas): string {
  const numero = s.numero && !["0", "None", "S/N"].includes(s.numero) ? s.numero : "";
  return direccionPromo({ calle: s.calle, numero, nombre_sucursal: s.nombre_sucursal, barrio: null, localidad: "" });
}

/*
  La sucursal que la persona eligio de cada super (por la clave de su direccion).
  Dura la visita y se olvida al cambiar de zona.
*/
const CLAVE = "changuito.ofertas.sucursales";

export function sucursalElegida(zona: string, super_: string): string | null {
  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(CLAVE) ?? "null") as { zona: string; porSuper: Record<string, string> } | null;
    return guardado?.zona === zona ? (guardado.porSuper[super_] ?? null) : null;
  } catch {
    return null;
  }
}

export function recordarSucursal(zona: string, super_: string, sucursal: string): void {
  try {
    const guardado = JSON.parse(window.sessionStorage.getItem(CLAVE) ?? "null") as { zona: string; porSuper: Record<string, string> } | null;
    const porSuper = guardado?.zona === zona ? guardado.porSuper : {};
    window.sessionStorage.setItem(CLAVE, JSON.stringify({ zona, porSuper: { ...porSuper, [super_]: sucursal } }));
  } catch {
    // Sin almacenamiento, al volver se muestra la mas cercana.
  }
}

/** La promo que se dice como "con que pagar hoy" en un super. */
export function promoDelBanco(promos: PromoBancaria[], hoy: string, cadena: string, tarjetas: Tarjetas): PromoBancaria | null {
  const usables = promosDelDia(promos, diaDeLaSemana(hoy), [cadena], tarjetas, true).filter(
    (p) => !p.segmento || tarjetas.segmentos.includes(p.segmento),
  );
  return usables.find((p) => p.canal !== "online" && !p.rubros?.length) ?? usables[0] ?? null;
}

/**
 * "Hoy 20% con MODO, hasta $ 20.000": la mejor promo bancaria de hoy en la
 * cadena, de las tarjetas marcadas si hay alguna y sin las de un segmento que no
 * se marco. Primero las que sirven comprando cualquier cosa en la sucursal; una
 * online o de algunos rubros, solo si no hay otra. `detalle` es lo que hace falta
 * para que el porcentaje sea cierto ("con Visa credito vinculada"). null sin promo.
 */
export function bancoDeHoy(
  promos: PromoBancaria[],
  hoy: string,
  cadena: string,
  tarjetas: Tarjetas,
): { principal: string; resto: string; detalle: string } | null {
  const mejor = promoDelBanco(promos, hoy, cadena, tarjetas);
  if (!mejor) return null;
  const detalle = [
    mejor.canal === "online" && "solo online",
    mejor.rubros?.length && `en ${mejor.rubros.join(", ")}`,
    mejor.compra_minima && `desde ${formatearPesos(mejor.compra_minima)}`,
    mejor.nota,
  ].filter(Boolean).join(" · ");
  return {
    principal: `Hoy ${mejor.porcentaje}% con ${mejor.entidad}`,
    resto: mejor.tope ? `, hasta ${formatearPesos(mejor.tope)}` : "",
    detalle: detalle.charAt(0).toUpperCase() + detalle.slice(1),
  };
}
export const nombreDeOferta = (o: Oferta) => nombreLegible(o.nombre ?? o.descripcion, o.marca);
