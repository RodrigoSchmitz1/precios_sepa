import type { Gasto, TicketLeido } from "../types";
import type { TicketParaPuntos } from "../api/puntos";

/**
 * Lo que se manda a la API para sumar un ticket de super confirmado, o null si
 * falta algo que la API exige (CUIT, comprobante o CAE). La API decide los
 * puntos: aca solo van los productos y sus importes.
 */
export function ticketParaPuntos(leido: TicketLeido, guardado: Gasto): TicketParaPuntos | null {
  if (!leido.cuit_comercio || !leido.comprobante || !leido.cae) return null;
  return {
    cuit: leido.cuit_comercio,
    comprobante: leido.comprobante,
    cae: leido.cae,
    cae_vencimiento: leido.cae_vencimiento ?? null,
    fecha: guardado.fecha,
    total: guardado.total,
    lineas: guardado.lineas.filter((l) => l.id_producto && l.importe > 0).map((l) => ({ id_producto: l.id_producto as string, importe: l.importe })),
  };
}
