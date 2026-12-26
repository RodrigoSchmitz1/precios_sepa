/*
  Lo que pasa con una compra al terminarla (openspec terminar-la-compra): se
  avisa al hogar, se guarda en el telefono lo que se llevo y, al confirmar que
  se pago, se guarda el gasto una sola vez y se saca de la lista lo llevado.
*/
import type { Gasto, ItemLista } from "../types";
import { guardarCompras, leerTodas, type CompraDelHogar, type ModoDeCompra } from "./comprasDelHogar";
import { descartarPendiente, gastoDeCompraOnline, guardarPendiente, leerPendiente, type CompraOnline } from "./compraOnline";
import { guardarGastos, leerGastos } from "./gastos";
import { leerCuenta, marcarPendientes, EVENTO_LISTA_LOCAL } from "./sincronizar";
import { sumarGastoDesdeAfuera, type ResultadoSumar } from "./sumarGasto";

/** Cambio un gasto desde acá: Mis gastos lo vuelve a leer. */
export const EVENTO_GASTOS = "changuito:gastos";
const avisarGastos = () => window.dispatchEvent(new Event(EVENTO_GASTOS));

export const nuevoIdDeCompra = (ahora = Date.now()) => `${ahora.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Con cuenta, el cambio queda para subir en el momento. */
function marcar(ids: string[], borrado: boolean): void {
  const cuenta = leerCuenta();
  if (!cuenta || ids.length === 0) return;
  marcarPendientes(ids.map((id) => ({ espacio: cuenta.espacio, id: `c-${id}`, tipo: "compra", borrado })));
  window.dispatchEvent(new Event(EVENTO_LISTA_LOCAL));
}

export function ponerCompra(compra: CompraDelHogar): void {
  guardarCompras([...leerTodas().filter((c) => c.id !== compra.id), compra]);
  marcar([compra.id], false);
}

/** Se arrepintio, ya la tiene o termino en el super: deja de verse para todos. */
export function sacarCompra(id: string): void {
  const todas = leerTodas();
  if (!todas.some((c) => c.id === id)) return;
  guardarCompras(todas.filter((c) => c.id !== id));
  marcar([id], true);
}

/** La compra de esta persona que sigue en curso en ese modo. */
const propiaEnCurso = (modo: (m: ModoDeCompra) => boolean) => {
  const uid = leerCuenta()?.uid ?? "";
  return leerTodas().filter((c) => c.estado === "en_curso" && c.de === uid && modo(c.modo));
};

/** "Voy yo": el hogar ve que la esta haciendo. Una sola en persona a la vez. */
export function empezarEnPersona(sitio: string, ahora = Date.now()): void {
  for (const c of propiaEnCurso((m) => m === "voy")) sacarCompra(c.id);
  ponerCompra({ id: nuevoIdDeCompra(ahora), sitio: sitio.slice(0, 40) || "el súper", modo: "voy", estado: "en_curso", de: leerCuenta()?.uid ?? "", desde: ahora });
}

export function terminarEnPersona(): void {
  for (const c of propiaEnCurso((m) => m === "voy")) sacarCompra(c.id);
}

/** "Pagar en {super}": el telefono recuerda lo que se llevo y el hogar se entera. */
export function llevarAlSitio(
  compra: Omit<CompraOnline, "llevada" | "id" | "estimado" | "sin"> & { modo: "retira" | "traen" },
  ahora = Date.now(),
): void {
  const anterior = leerPendiente(ahora);
  if (anterior?.id) sacarCompra(anterior.id);
  const id = nuevoIdDeCompra(ahora);
  guardarPendiente({ ...compra, id, llevada: ahora });
  ponerCompra({ id, sitio: compra.sitio, modo: compra.modo, estado: "en_curso", de: leerCuenta()?.uid ?? "", desde: ahora });
}

/** "Todavía no": la lista queda entera, con "Ya pagué", y el hogar deja de ver el aviso. */
export function todaviaNo(): void {
  const compra = leerPendiente();
  if (!compra) return;
  guardarPendiente({ ...compra, sin: true });
  if (compra.id) sacarCompra(compra.id);
}

/** De la lista sale lo que se llevo. Lo que alguien subio o sumo despues, queda. */
export function listaSinLoLlevado(lista: ItemLista[], llevado: { id_producto: string; cantidad: number }[]): ItemLista[] {
  const cuanto = new Map(llevado.map((i) => [i.id_producto, i.cantidad]));
  return lista.flatMap((i) => {
    const queda = i.cantidad - (cuanto.get(i.id_producto) ?? 0);
    if (queda <= 0) return [];
    return [queda === i.cantidad ? i : { ...i, cantidad: queda }];
  });
}

export const idDelGasto = (compra: Pick<CompraOnline, "id" | "llevada">) => `compra-${compra.id ?? compra.llevada.toString(36)}`;

export type Confirmada = { gasto: Gasto; compra: CompraOnline; yaEstaba: boolean };

/**
 * "Sí, pagué": un gasto con el total estimado. Confirmar dos veces, o en dos
 * pantallas, deja uno solo porque el gasto lleva el id de la compra.
 */
export function confirmarPago(
  compra: CompraOnline,
  fecha: string,
  ahora = Date.now(),
): { ok: true; confirmada: Confirmada } | Extract<ResultadoSumar, { ok: false }> {
  const id = idDelGasto(compra);
  const previo = leerGastos().find((g) => g.id === id);
  let gasto = previo;
  if (!gasto) {
    const cuenta = leerCuenta();
    const r = sumarGastoDesdeAfuera({ ...gastoDeCompraOnline(compra, { total: compra.total, fecha }, ahora), id, estimado: true }, cuenta, ahora);
    if (!r.ok) return r;
    gasto = r.gasto;
    avisarGastos();
  }
  descartarPendiente();
  if (compra.id && compra.modo) {
    ponerCompra({ id: compra.id, sitio: compra.sitio, modo: compra.modo, estado: "pagada", de: leerCuenta()?.uid ?? "", desde: ahora });
  }
  return { ok: true, confirmada: { gasto, compra, yaEstaba: Boolean(previo) } };
}

/** "Corregir": lo que se pago de verdad. Deja de ser estimado. */
export function corregirGasto(id: string, cambios: { total: number; fecha: string; pago?: Gasto["pago"] }, ahora = Date.now()): boolean {
  const gastos = leerGastos();
  const gasto = gastos.find((g) => g.id === id);
  if (!gasto) return false;
  const corregido: Gasto = { ...gasto, total: cambios.total, fecha: cambios.fecha, ...(cambios.pago ? { pago: cambios.pago } : {}), actualizado: ahora };
  delete corregido.estimado;
  if (!guardarGastos(gastos.map((g) => (g.id === id ? corregido : g)))) return false;
  const cuenta = leerCuenta();
  if (cuenta) {
    marcarPendientes([{ espacio: cuenta.espacio, id, tipo: "gasto", borrado: false }]);
    window.dispatchEvent(new Event(EVENTO_LISTA_LOCAL));
  }
  avisarGastos();
  return true;
}

/** Dias despues de una compra estimada en que un ticket del mismo super puede ser ese. */
export const DIAS_PARA_EL_TICKET = 7;

const dias = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
};

/** La compra estimada que este ticket podria reemplazar, o null. */
export function compraDeEseTicket(gastos: Gasto[], ticket: Pick<Gasto, "id" | "origen" | "cadena" | "cadenas_sepa" | "fecha">): Gasto | null {
  if (ticket.origen !== "foto") return null;
  const suyas = new Set(ticket.cadenas_sepa ?? []);
  const mismoSuper = (g: Gasto) => g.cadena === ticket.cadena || (g.cadenas_sepa ?? []).some((c) => suyas.has(c));
  return (
    gastos
      .filter((g) => g.estimado && g.id !== ticket.id && mismoSuper(g))
      .filter((g) => dias(ticket.fecha) - dias(g.fecha) >= 0 && dias(ticket.fecha) - dias(g.fecha) <= DIAS_PARA_EL_TICKET)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] ?? null
  );
}
