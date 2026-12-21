import type { Gasto, TicketLeido } from "../types";
import type { ConstantesDePuntos, ResultadoDeTicket, TicketParaPuntos } from "../api/puntos";

/**
 * Lo que se manda a la API para sumar un ticket de super confirmado, o null si
 * falta algo que la API exige (CUIT, comprobante o CAE). La API decide los
 * puntos: aca solo van los productos y sus importes. Las lineas van antes de
 * descuentos y el total despues, asi que se mandan tambien los descuentos para
 * que la cuenta cierre.
 */
export function ticketParaPuntos(leido: TicketLeido, guardado: Gasto): TicketParaPuntos | null {
  if (!leido.cuit_comercio || !leido.comprobante || !leido.cae) return null;
  return {
    cuit: leido.cuit_comercio,
    comprobante: leido.comprobante,
    cae: leido.cae,
    cae_vencimiento: leido.cae_vencimiento ?? null,
    // La pantalla de revision deja corregir a mano: para los puntos vale lo que dice el ticket. El total
    // puede bajar pero no subir, los descuentos son los leidos y entre dos fechas vale la mas vieja.
    fecha: leido.fecha && leido.fecha < guardado.fecha ? leido.fecha : guardado.fecha,
    total: leido.total == null ? null : Math.min(leido.total, guardado.total),
    descuentos: Math.round(leido.descuentos.reduce((suma, d) => suma + (d.importe > 0 ? d.importe : 0), 0) * 100) / 100,
    lineas: guardado.lineas.filter((l) => l.id_producto && l.importe > 0).map((l) => ({ id_producto: l.id_producto as string, importe: l.importe })),
  };
}

/** El nombre en singular con 1 y en plural con el resto. */
export function nombreSegun(n: number, nombre: ConstantesDePuntos["nombre"]): string {
  return n === 1 ? nombre.singular : nombre.plural;
}

/** Mayuscula inicial, para cuando el nombre abre una frase. Un nombre vacio queda vacio. */
export function capitalizar(texto: string): string {
  return texto ? texto[0].toUpperCase() + texto.slice(1) : texto;
}

/** Lo que se le dice a la persona despues de guardar un ticket; null si no hay nada que decir. */
export function textoDelResultado(r: ResultadoDeTicket, nombre: ConstantesDePuntos["nombre"]): string | null {
  if (!r.activo) return null;
  if (r.suma) return `+${r.puntos.toLocaleString("es-AR")} ${nombreSegun(r.puntos, nombre)}${r.doble ? " (doble por ser socio fundador)" : ""}`;
  return r.mensaje ?? null;
}

/** Cuando falla el pedido: el mensaje de la API si lo hay, y si no, uno general. Con los puntos apagados
 *  a mitad de sesion (motivo "apagado") no hay nada que decir: null. */
export function textoDeFalla(error: unknown): string | null {
  if ((error as { motivo?: string } | null)?.motivo === "apagado") return null;
  return error instanceof Error && error.message ? error.message : "No pudimos sumar los puntos de este ticket.";
}

/**
 * Lo que se le dice a quien guarda un ticket sin cuenta. En la app de Android no hay inicio de
 * sesion (hayInicioDeSesion es false): ahi no se promete lo que no se puede cumplir.
 */
export function textoSinCuenta(plural: string, hayInicio: boolean): string | null {
  return hayInicio ? `Con una cuenta, este ticket sumaría ${plural}.` : null;
}
