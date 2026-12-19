import { mesEnPalabras } from "../formato";
import type { TuPrecio } from "../comidasGuardadas";
import type { AlimentoBase } from "./bases";
import { DIAS_DE_PRECIOS_DE_USUARIOS, MESES_DE_PRECIO_VIGENTE, USUARIOS_PARA_MEDIANA } from "./reglas";
import { diasEntre } from "../objetivo";

/*
  De donde sale un precio para decir "barato" (openspec ayudante-fitness). Sin
  precio no se dice: ni de las cadenas (se sacaron el 15-12) ni inventado.
  Tres fuentes: el promedio del INDEC para el GBA, "Tu precio" y, cuando se
  prendan las senales anonimas, la mediana de los usuarios de la zona.
*/

export type PreciosDeReferencia = { fuente: string; region: string; mes: string; precios: Record<string, number> };

/** Las medianas de usuarios esperan a la AAIP, igual que las senales anonimas. */
export const PRECIOS_DE_USUARIOS_ACTIVOS = false;

export type PrecioConFuente = { precio_kg: number; fuente: "referencia" | "tuyo" | "usuarios"; texto: string };

/** "2026-11" -> meses desde el anio 0, para restar. */
const mesesDe = (aaaamm: string) => Number(aaaamm.slice(0, 4)) * 12 + Number(aaaamm.slice(5, 7));

/** La serie sirve si su mes no tiene mas de 2 meses de antiguedad (y no es del futuro lejano). */
export function referenciaVigente(ref: PreciosDeReferencia | null | undefined, hoy: string): PreciosDeReferencia | null {
  if (!ref || !/^\d{4}-\d{2}$/.test(ref.mes)) return null;
  const antiguedad = mesesDe(hoy.slice(0, 7)) - mesesDe(ref.mes);
  return antiguedad >= 0 && antiguedad <= MESES_DE_PRECIO_VIGENTE ? ref : null;
}

export type RegistroDePrecio = { usuario: string; fecha: string; precio_kg: number };

/** La mediana de lo que cargaron al menos 5 usuarios distintos en los ultimos 30 dias; si no, null. */
export function medianaDeUsuarios(registros: RegistroDePrecio[], hoy: string): number | null {
  const ultimo = new Map<string, RegistroDePrecio>();
  for (const r of registros) {
    const dias = diasEntre(r.fecha, hoy);
    if (dias < 0 || dias >= DIAS_DE_PRECIOS_DE_USUARIOS) continue;
    const antes = ultimo.get(r.usuario);
    if (!antes || r.fecha > antes.fecha) ultimo.set(r.usuario, r);
  }
  if (ultimo.size < USUARIOS_PARA_MEDIANA) return null;
  const orden = [...ultimo.values()].map((r) => r.precio_kg).sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

export type FuentesDePrecio = {
  referencia: PreciosDeReferencia | null;
  tuPrecio: TuPrecio;
  /** Medianas por clave de las bases, ya filtradas por la regla de 5 usuarios. */
  usuarios?: Record<string, number>;
};

/** El precio de un alimento: primero el tuyo, despues el de usuarios de tu zona y por ultimo el de referencia. */
export function precioDe(alimento: AlimentoBase, fuentes: FuentesDePrecio, hoy: string): PrecioConFuente | null {
  const tuyo = fuentes.tuPrecio[`${alimento.origen}|${alimento.nombre.toLowerCase()}`];
  if (tuyo) return { precio_kg: tuyo.precio_kg, fuente: "tuyo", texto: "Tu precio" };
  const deUsuarios = PRECIOS_DE_USUARIOS_ACTIVOS ? fuentes.usuarios?.[alimento.clave] : undefined;
  if (deUsuarios) return { precio_kg: deUsuarios, fuente: "usuarios", texto: "precio de usuarios de tu zona" };
  const ref = referenciaVigente(fuentes.referencia, hoy);
  const id = alimento.clave.split(":")[1];
  const delIndec = ref?.precios[id];
  if (ref && delIndec) return { precio_kg: delIndec, fuente: "referencia", texto: `${ref.fuente}, ${ref.region}, ${mesEnPalabras(`${ref.mes}-01`)}` };
  return null;
}
