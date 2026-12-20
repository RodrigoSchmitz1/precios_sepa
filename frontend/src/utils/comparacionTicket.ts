/*
  "En la cadena mas barata de tu zona hubieras pagado..." (openspec
  mis-gastos-y-barra-nueva).

  Precio de lista contra precio de lista: las lineas vinculadas del ticket tal
  como figuran, antes de los descuentos, contra lo que cobra cada cadena de la
  zona por esos mismos productos (precio por cadena para todo el pais, el de
  Tu lista). Comparar lo pagado con promos contra precios de lista haria
  parecer cara una compra hecha con descuento.
*/
import type { ComparacionGuardada, Gasto, ResultadoLista, TotalCadenaLista } from "../types";
import { MAXIMO_PRODUCTOS } from "./lista";
import { sumarDias } from "./topes";

/* Cuando se guarda la comparacion de un ticket (openspec ahorro-por-ticket). La
   cotizacion es de hoy: en un ticket mas viejo, la suba de precios pasaria por
   ahorro. Con una sola cadena completa no hay contra que medir. */
export const DIAS_PARA_COMPARAR = 7;
export const MINIMO_CADENAS_COMPLETAS = 2;

export type ItemsDelTicket = {
  items: { id_producto: string; cantidad: number }[];
  /** Lo que figura en el ticket para esos productos, antes de descuentos. */
  pagado: number;
  /** Fraccion del importe de las lineas que esta vinculada a un producto. */
  cobertura: number;
  /** Productos que quedaron afuera por el tope de la cotizacion. */
  recortados: number;
};

export function itemsDelTicket(gasto: Gasto): ItemsDelTicket {
  const bruto = gasto.lineas.reduce((s, l) => s + l.importe, 0);
  const porProducto = new Map<string, { cantidad: number; importe: number }>();
  for (const l of gasto.lineas) {
    if (!l.id_producto || l.importe <= 0) continue;
    const previo = porProducto.get(l.id_producto) ?? { cantidad: 0, importe: 0 };
    porProducto.set(l.id_producto, {
      cantidad: previo.cantidad + Math.max(1, Math.round(l.cantidad)),
      importe: previo.importe + l.importe,
    });
  }
  // Con mas productos que el tope de la cotizacion, entran los de mayor importe.
  const ordenados = [...porProducto.entries()].sort((a, b) => b[1].importe - a[1].importe);
  const usados = ordenados.slice(0, MAXIMO_PRODUCTOS);
  const pagado = usados.reduce((s, [, v]) => s + v.importe, 0);
  return {
    items: usados.map(([id_producto, v]) => ({ id_producto, cantidad: Math.min(v.cantidad, 99) })),
    pagado: Math.round(pagado * 100) / 100,
    cobertura: bruto > 0 ? pagado / bruto : 0,
    recortados: ordenados.length - usados.length,
  };
}

export type Comparacion =
  | { estado: "sin-zona" }
  | { estado: "poca-cobertura"; cobertura: number }
  | { estado: "sin-cadena-completa" }
  | { estado: "ok"; pagado: number; cadena: string; total: number; diferencia: number; esLaMisma: boolean };

/** Si el ticket se compro en esa cadena, sin mirar mayusculas ni acentos. */
export function esCadenaDelTicket(gasto: Gasto, cadena: string): boolean {
  const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return gasto.cadenas_sepa.some((c) => normal(c) === normal(cadena)) || normal(gasto.cadena) === normal(cadena);
}

/** Las cadenas de la zona que tienen TODOS los productos vinculados. */
function cadenasCompletas(datos: ItemsDelTicket, cotizacion: ResultadoLista): TotalCadenaLista[] {
  return (cotizacion.zona?.cadenas ?? []).filter((c) => c.completa && c.productos_con_precio === datos.items.length);
}

const laMasBarata = (cadenas: TotalCadenaLista[]) => cadenas.reduce((a, b) => (b.total < a.total ? b : a));

/** La cadena de la zona mas barata que tiene TODOS los productos vinculados. */
export function compararTicket(
  gasto: Gasto,
  datos: ItemsDelTicket,
  cotizacion: ResultadoLista | null,
  coberturaMinima: number,
): Comparacion {
  if (datos.cobertura < coberturaMinima || datos.items.length === 0) {
    return { estado: "poca-cobertura", cobertura: datos.cobertura };
  }
  if (!cotizacion?.zona) return { estado: "sin-zona" };
  const completas = cadenasCompletas(datos, cotizacion);
  if (completas.length === 0) return { estado: "sin-cadena-completa" };
  const masBarata = laMasBarata(completas);
  return {
    estado: "ok",
    pagado: datos.pagado,
    cadena: masBarata.cadena,
    total: masBarata.total,
    diferencia: Math.round((datos.pagado - masBarata.total) * 100) / 100,
    esLaMisma: esCadenaDelTicket(gasto, masBarata.cadena),
  };
}

/** Si a este ticket todavia se le puede guardar la comparacion. */
export function puedeCompararse(gasto: Gasto, coberturaMinima: number, hoy: string): boolean {
  if (gasto.origen !== "foto" || gasto.comparacion || gasto.fecha < sumarDias(hoy, -DIAS_PARA_COMPARAR)) return false;
  const datos = itemsDelTicket(gasto);
  return datos.items.length > 0 && datos.cobertura >= coberturaMinima;
}

/** Lo que queda guardado con el ticket, o null si no hay con que compararlo. */
export function armarComparacion(
  gasto: Gasto,
  precios: Record<string, Record<string, number>>,
  cadenasZona: Set<string>,
  coberturaMinima: number,
  hoy: string,
): ComparacionGuardada | null {
  if (!puedeCompararse(gasto, coberturaMinima, hoy)) return null;
  const datos = itemsDelTicket(gasto);
  const completas = cadenasCompletas(datos, cotizacionDePrecios(datos, precios, cadenasZona));
  if (completas.length < MINIMO_CADENAS_COMPLETAS) return null;
  const masCara = completas.reduce((a, b) => (b.total > a.total ? b : a));
  const masBarata = laMasBarata(completas);
  const usados = new Set(datos.items.map((i) => i.id_producto));
  return {
    cara: { cadena: masCara.cadena, total: masCara.total },
    barata: { cadena: masBarata.cadena, total: masBarata.total },
    pagado: datos.pagado,
    productos: gasto.lineas.filter((l) => l.id_producto && l.importe > 0 && usados.has(l.id_producto)).length,
    productos_del_ticket: gasto.lineas.length,
  };
}

/** Los totales por cadena de la zona, armados con precios ya pedidos. */
function cotizacionDePrecios(datos: ItemsDelTicket, precios: Record<string, Record<string, number>>, cadenasZona: Set<string>): ResultadoLista {
  const totales = new Map<string, { total: number; productos: number }>();
  for (const item of datos.items) {
    for (const [cadena, precio] of Object.entries(precios[item.id_producto] ?? {})) {
      if (!cadenasZona.has(cadena)) continue;
      const t = totales.get(cadena) ?? { total: 0, productos: 0 };
      t.total += precio * item.cantidad;
      t.productos += 1;
      totales.set(cadena, t);
    }
  }
  const cadenas: TotalCadenaLista[] = [...totales.entries()].map(([cadena, t]) => ({
    cadena,
    total: Math.round(t.total * 100) / 100,
    productos_con_precio: t.productos,
    completa: t.productos === datos.items.length,
    faltan: [],
  }));
  return { zona: { cadenas, combinando_cadenas: 0, no_en_zona: [], mas_barato: {} } } as unknown as ResultadoLista;
}

/**
 * La misma comparacion, para todos los tickets del mes con UNA sola cotizacion
 * (openspec app-para-el-usuario): la lista de movimientos dice "en X: −$ Y"
 * sin un pedido por ticket. `precios` es el precio de cada producto en cada
 * cadena (lo que devuelve cotizarLista) y `cadenasZona`, los nombres de las
 * cadenas de la zona como vienen en esa respuesta.
 */
export function compararConPrecios(
  gasto: Gasto,
  precios: Record<string, Record<string, number>>,
  cadenasZona: Set<string>,
  coberturaMinima: number,
): Comparacion {
  const datos = itemsDelTicket(gasto);
  return compararTicket(gasto, datos, cotizacionDePrecios(datos, precios, cadenasZona), coberturaMinima);
}
