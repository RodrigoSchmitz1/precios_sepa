/*
  Quien pago y como se reparte un gasto del hogar (openspec gastos-compartidos).
  Por defecto paga quien lo carga y se reparte en partes iguales entre los
  miembros de ese momento, guardado explicito (ver partesIguales).
*/
import { origenPublico } from "./plataforma";
import type { Gasto } from "../types";
import type { Miembro, PagoEntreMiembros } from "./saldoHogar";
import { formatearPesos } from "./formato";
import { hoyEnArgentina, nuevoId } from "./gastos";

export type QuienPagoValor = { pago_de: string; reparto: Record<string, number> | null };

export const nombreDe = (miembros: Miembro[], uid: string | null | undefined) =>
  miembros.find((m) => m.uid === uid)?.nombre ?? "Ex miembro";

/** "mitad y mitad", "en partes iguales", "todo para Sofía" o "Rodrigo 70 % · Sofía 30 %". */
export function textoDelReparto(reparto: Record<string, number> | null | undefined, miembros: Miembro[]): string {
  const activos = miembros.filter((m) => !m.ex);
  if (!reparto) return activos.length === 2 ? "mitad y mitad" : "en partes iguales";
  const conParte = Object.entries(reparto).filter(([, v]) => v > 0);
  if (conParte.length === 1) return `todo para ${nombreDe(miembros, conParte[0][0])}`;
  const valores = conParte.map(([, v]) => v);
  if (valores.every((v) => Math.abs(v - valores[0]) < 0.01)) return conParte.length === 2 ? "mitad y mitad" : "en partes iguales";
  return conParte.map(([u, v]) => `${nombreDe(miembros, u)} ${Math.round(v * 100) / 100} %`).join(" · ");
}

/** "Pagó Rodrigo · mitad y mitad", o null si el gasto no es del hogar. */
export function textoQuienPago(g: Pick<Gasto, "pago_de" | "reparto">, miembros: Miembro[]): string | null {
  if (!g.pago_de) return null;
  return `Pagó ${nombreDe(miembros, g.pago_de)} · ${textoDelReparto(g.reparto, miembros)}`;
}

/**
 * "Partes iguales" se guarda explicito, entre los miembros de ese momento: asi
 * sumar o sacar a alguien despues no cambia el reparto de los gastos viejos
 * (spec: al salir alguien, el saldo de los demas no cambia).
 */
export function partesIguales(miembros: Miembro[]): Record<string, number> {
  const activos = miembros.filter((m) => !m.ex);
  return Object.fromEntries(activos.map((m) => [m.uid, 100 / Math.max(1, activos.length)]));
}

/** El reparto es partes iguales entre todos los miembros activos. */
export function esPartesIguales(reparto: Record<string, number> | null | undefined, miembros: Miembro[]): boolean {
  if (!reparto) return true;
  const activos = miembros.filter((m) => !m.ex);
  const conParte = Object.entries(reparto).filter(([, v]) => v > 0);
  return conParte.length === activos.length && conParte.every(([u, v]) => activos.some((m) => m.uid === u) && Math.abs(v - 100 / activos.length) < 0.01);
}

/** null si el reparto sirve; si no, que decir. */
export function problemaDelReparto(reparto: Record<string, number> | null): string | null {
  if (!reparto) return null;
  const valores = Object.values(reparto);
  if (valores.some((v) => !Number.isFinite(v) || v < 0 || v > 100)) return "Cada parte va de 0 a 100 %.";
  if (Math.abs(valores.reduce((s, v) => s + v, 0) - 100) > 0.01) return "El reparto tiene que sumar 100 %.";
  return null;
}

/** "Sofía le pagó $ 12.300 a Rodrigo", para los movimientos. */
export function fraseDelPago(p: PagoEntreMiembros, miembros: Miembro[]): string {
  return `${nombreDe(miembros, p.de)} le pagó ${formatearPesos(p.monto)} a ${nombreDe(miembros, p.a)}`;
}

/** El pago que anota "Saldamos". */
export function pagoNuevo(de: string, a: string, monto: number, ahora = Date.now()): PagoEntreMiembros {
  return { id: nuevoId(), de, a, monto, fecha: hoyEnArgentina(), creado: ahora, actualizado: ahora };
}

/** El link de una invitacion: el codigo va en el fragmento, que no llega al servidor. */
export function linkDeInvitacion(codigo: string, origen = origenPublico()): string {
  return `${origen}/gastos/unirse#c=${encodeURIComponent(codigo)}`;
}
