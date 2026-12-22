/*
  Sumar un gasto a Mis gastos desde otra pantalla (openspec tarjeta-de-credito,
  decision 4): la compra online confirmada en Mi compra y el consumo de la
  tarjeta que se pasa a Mis gastos.

  Hace lo mismo que Mis gastos al anotar: en un hogar, por defecto paga quien lo
  carga y se reparte en partes iguales; con cuenta, el gasto queda pendiente de
  subir. Antes de esto, la compra online guardada desde Mi compra no se marcaba y
  una sincronizacion que reemplaza todo la sacaba del telefono.
*/
import type { Gasto } from "../types";
import { agregarGasto, guardarGastos, leerGastos } from "./gastos";
import { partesIguales } from "./reparto";
import { marcarPendientes, type EstadoCuenta } from "./sincronizar";

/** En un hogar, quien pago y el reparto por defecto (si el gasto no los trae). */
export function conHogarPorDefecto(gasto: Gasto, cuenta: EstadoCuenta | null): Gasto {
  if (!cuenta?.hogar || gasto.pago_de) return gasto;
  return { ...gasto, pago_de: cuenta.uid, reparto: partesIguales(cuenta.hogar.miembros) };
}

export type ResultadoSumar = { ok: true; gasto: Gasto } | { ok: false; motivo: "lleno" | "sin_guardar" };

/**
 * Agrega el gasto a los del telefono, lo guarda y, con cuenta (`cuenta` solo si
 * la cuenta esta activa), lo deja pendiente de subir en el espacio actual.
 */
export function sumarGastoDesdeAfuera(gasto: Gasto, cuenta: EstadoCuenta | null, ahora = Date.now()): ResultadoSumar {
  const final = { ...conHogarPorDefecto(gasto, cuenta), actualizado: ahora };
  const nuevos = agregarGasto(leerGastos(), final);
  if (!nuevos) return { ok: false, motivo: "lleno" };
  if (!guardarGastos(nuevos)) return { ok: false, motivo: "sin_guardar" };
  if (cuenta) marcarPendientes([{ espacio: cuenta.espacio, id: final.id, tipo: "gasto", borrado: false }]);
  return { ok: true, gasto: final };
}

/** "Deshacer" de "Termine la compra": saca los gastos recien sumados, tambien de la cuenta. */
export function quitarGastos(ids: string[], cuenta: EstadoCuenta | null): void {
  guardarGastos(leerGastos().filter((g) => !ids.includes(g.id)));
  if (cuenta) marcarPendientes(ids.map((id) => ({ espacio: cuenta.espacio, id, tipo: "gasto", borrado: true })));
}
