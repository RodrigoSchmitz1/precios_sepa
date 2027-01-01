/*
  Tu compra habitual (openspec mis-gastos-para-volver): los productos que se
  repiten en tus tickets. De aca salen "lo que compras seguido esta en promo
  cerca" y "donde te conviene la proxima compra", asi las dos secciones hablan
  de los mismos productos. Todo en el telefono, con los tickets ya guardados.
*/
import type { Gasto } from "../types";
import { conProductos } from "./compraOnline";
import { esDelSuper } from "./gastos";

export const DIAS_COMPRA_HABITUAL = 90;
export const MINIMO_TICKETS_POR_PRODUCTO = 2;
export const MAXIMO_PRODUCTOS_HABITUALES = 30;
/** Con menos productos repetidos no se habla de "compra habitual". */
export const MINIMO_PRODUCTOS_HABITUALES = 3;

export type ProductoHabitual = { id_producto: string; descripcion: string; cantidad: number; tickets: number };

/** AAAA-MM-DD de hace n dias, sin new Date("AAAA-MM-DD") (corre un dia en la Argentina). */
export function fechaHaceDias(hoy: string, dias: number): string {
  const [a, m, d] = hoy.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d - dias));
  return fecha.toISOString().slice(0, 10);
}

function mediana(valores: number[]): number {
  const orden = [...valores].sort((x, y) => x - y);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

export function compraHabitual(gastos: Gasto[], hoy: string): ProductoHabitual[] {
  const desde = fechaHaceDias(hoy, DIAS_COMPRA_HABITUAL);
  const porProducto = new Map<string, { descripcion: string; cantidades: number[]; tickets: Set<string>; importe: number }>();
  for (const g of gastos) {
    if (!esDelSuper(g) || !conProductos(g) || g.fecha < desde || g.fecha > hoy) continue;
    for (const l of g.lineas) {
      if (!l.id_producto || l.importe <= 0) continue;
      const p = porProducto.get(l.id_producto) ?? { descripcion: l.nombre ?? l.descripcion, cantidades: [], tickets: new Set(), importe: 0 };
      p.cantidades.push(Math.max(1, Math.round(l.cantidad)));
      p.tickets.add(g.id);
      p.importe += l.importe;
      porProducto.set(l.id_producto, p);
    }
  }
  const habituales = [...porProducto.entries()]
    .filter(([, p]) => p.tickets.size >= MINIMO_TICKETS_POR_PRODUCTO)
    .sort((a, b) => b[1].tickets.size - a[1].tickets.size || b[1].importe - a[1].importe)
    .slice(0, MAXIMO_PRODUCTOS_HABITUALES)
    .map(([id_producto, p]) => ({
      id_producto,
      descripcion: p.descripcion,
      cantidad: Math.max(1, Math.round(mediana(p.cantidades))),
      tickets: p.tickets.size,
    }));
  return habituales.length >= MINIMO_PRODUCTOS_HABITUALES ? habituales : [];
}

/** Falta cuando ya paso este tanto del tiempo que suele haber entre dos compras. */
export const PARTE_DEL_CICLO_PARA_FALTAR = 0.8;

export type ProductoQueFalta = ProductoHabitual & { dias: number };

const enDias = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
};

/**
 * "Te estará faltando" (openspec terminar-la-compra): de la compra habitual, lo
 * que no esta en la lista y ya toca comprar. En un hogar los gastos son los de
 * toda la casa. Cada cuanto = de la primera a la ultima compra, por las veces
 * menos una.
 */
export function teEstaraFaltando(gastos: Gasto[], hoy: string, enLista: ReadonlySet<string>): ProductoQueFalta[] {
  const desde = fechaHaceDias(hoy, DIAS_COMPRA_HABITUAL);
  const fechas = new Map<string, Set<string>>();
  for (const g of gastos) {
    if (!esDelSuper(g) || !conProductos(g) || g.fecha < desde || g.fecha > hoy) continue;
    for (const l of g.lineas) {
      if (!l.id_producto || l.importe <= 0) continue;
      fechas.set(l.id_producto, (fechas.get(l.id_producto) ?? new Set()).add(g.fecha));
    }
  }
  return compraHabitual(gastos, hoy).flatMap((p) => {
    const suyas = [...(fechas.get(p.id_producto) ?? [])].sort();
    if (enLista.has(p.id_producto) || suyas.length < 2) return [];
    const cada = (enDias(suyas[suyas.length - 1]) - enDias(suyas[0])) / (suyas.length - 1);
    const dias = enDias(hoy) - enDias(suyas[suyas.length - 1]);
    return dias >= cada * PARTE_DEL_CICLO_PARA_FALTAR ? [{ ...p, dias }] : [];
  });
}

/** "hace 4 semanas", "ayer": hace cuanto se compro. */
export function haceCuanto(dias: number): string {
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 14) return `hace ${dias} días`;
  if (dias < 60) return `hace ${Math.round(dias / 7)} semanas`;
  return `hace ${Math.round(dias / 30)} meses`;
}

/** De un ticket leido, con menos reconocidos no se ofrece repetir: seria un pedazo de la compra. */
export const MINIMO_PARA_REPETIR = 5;
/** Las hechas desde la app traen todo lo que se llevo: alcanza con dos. */
const MINIMO_COMPLETA = 2;

/** Los productos de la ultima compra de super con suficientes reconocidos, o null. */
export function ultimaCompra(gastos: Gasto[]): { id_producto: string; descripcion: string; cantidad: number }[] | null {
  return ultimaConFecha(gastos)?.items ?? null;
}

export function ultimaConFecha(gastos: Gasto[]): { fecha: string; items: { id_producto: string; descripcion: string; cantidad: number }[] } | null {
  const orden = [...gastos].filter((g) => esDelSuper(g) && conProductos(g)).sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado ?? 0) - (a.creado ?? 0));
  for (const g of orden) {
    const porId = new Map<string, { id_producto: string; descripcion: string; cantidad: number }>();
    for (const l of g.lineas) {
      if (!l.id_producto || l.importe <= 0) continue;
      const p = porId.get(l.id_producto) ?? { id_producto: l.id_producto, descripcion: l.nombre ?? l.descripcion, cantidad: 0 };
      p.cantidad += Math.max(1, Math.round(l.cantidad));
      porId.set(l.id_producto, p);
    }
    if (porId.size >= (g.origen === "foto" ? MINIMO_PARA_REPETIR : MINIMO_COMPLETA)) return { fecha: g.fecha, items: [...porId.values()] };
  }
  return null;
}

/**
 * "Lo que ya compraste": los productos reconocidos de tus compras de super, de
 * la mas nueva a la mas vieja, sin los que ya estan en la lista. Alcanza con una
 * compra; la cantidad es la de la ultima vez.
 */
export function loQueCompraste(gastos: Gasto[], hoy: string, enLista: ReadonlySet<string>): ProductoQueFalta[] {
  const orden = [...gastos]
    .filter((g) => esDelSuper(g) && conProductos(g) && g.fecha <= hoy)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado ?? 0) - (a.creado ?? 0));
  const porId = new Map<string, ProductoQueFalta & { gasto: string }>();
  for (const g of orden) {
    for (const l of g.lineas) {
      if (!l.id_producto || l.importe <= 0 || enLista.has(l.id_producto)) continue;
      const cantidad = Math.max(1, Math.round(l.cantidad));
      const p = porId.get(l.id_producto);
      if (!p) porId.set(l.id_producto, { id_producto: l.id_producto, descripcion: l.nombre ?? l.descripcion, cantidad, tickets: 1, dias: enDias(hoy) - enDias(g.fecha), gasto: g.id });
      else if (p.gasto === g.id) p.cantidad += cantidad;
    }
  }
  return [...porId.values()].slice(0, MAXIMO_PRODUCTOS_HABITUALES);
}
