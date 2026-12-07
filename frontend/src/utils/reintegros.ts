/*
  Los reintegros que le tienen que devolver al usuario (openspec tope-restante-
  y-reintegro-esperado): de los gastos con reintegro bancario, cuales siguen
  pendientes, cuales pasaron su plazo sin que el usuario marque que llegaron, y
  el total pendiente. Las fechas son AAAA-MM-DD y se comparan como texto.
*/
import type { Gasto } from "../types";

export type EstadoReintegro = "pendiente" | "vencido" | "recibido" | "no-llego";

export function estadoDelReintegro(gasto: Gasto, hoy: string): EstadoReintegro | null {
  const pago = gasto.pago;
  if (!pago || pago.tipo !== "reintegro" || pago.ahorro <= 0) return null;
  if (pago.recibido === "si") return "recibido";
  if (pago.recibido === "no") return "no-llego";
  return pago.acredita_hasta && hoy > pago.acredita_hasta ? "vencido" : "pendiente";
}

/** Los reintegros de unos gastos, del mas viejo al mas nuevo, y cuanto falta que llegue. */
export function reintegrosDelMes(gastos: Gasto[], hoy: string): { filas: { gasto: Gasto; estado: EstadoReintegro }[]; pendiente: number } {
  const filas = gastos
    .map((gasto) => ({ gasto, estado: estadoDelReintegro(gasto, hoy) }))
    .filter((f): f is { gasto: Gasto; estado: EstadoReintegro } => f.estado !== null)
    .sort((a, b) => a.gasto.fecha.localeCompare(b.gasto.fecha) || a.gasto.creado - b.gasto.creado);
  const pendiente = filas.filter((f) => f.estado !== "recibido").reduce((s, f) => s + f.gasto.pago!.ahorro, 0);
  return { filas, pendiente: Math.round(pendiente) };
}
