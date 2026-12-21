import { describe, expect, it } from "vitest";
import type { Gasto, TicketLeido } from "../types";
import { ticketParaPuntos } from "./puntos";

const linea = (id: string | null, importe: number) => ({
  descripcion: "x", cantidad: 1, precio_unitario: importe, importe, codigo: null, id_producto: id, nombre: null, categoria: "Otros", vinculo: "ninguno" as const,
});
const leido = (extra: Partial<TicketLeido> = {}): TicketLeido => ({
  cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha: "2026-12-20", comprobante: "0001-00000001", cuit_comercio: "30123456789",
  cae: "71234567890123", cae_vencimiento: "2026-12-30", total: 3000, lineas: [], descuentos: [], ...extra,
});
const guardado = { fecha: "2026-12-20", total: 3000, lineas: [linea("779", 2000), linea(null, 500), linea("780", 0)] } as unknown as Gasto;

describe("ticketParaPuntos", () => {
  it("manda solo productos vinculados con importe, sin puntos ni marcas", () => {
    const t = ticketParaPuntos(leido(), guardado)!;
    expect(t.lineas).toEqual([{ id_producto: "779", importe: 2000 }]);
    expect(Object.keys(t).sort()).toEqual(["cae", "cae_vencimiento", "comprobante", "cuit", "fecha", "lineas", "total"]);
  });
  it("sin CUIT, comprobante o CAE no hay nada que mandar", () => {
    expect(ticketParaPuntos(leido({ cae: null }), guardado)).toBeNull();
    expect(ticketParaPuntos(leido({ comprobante: null }), guardado)).toBeNull();
    expect(ticketParaPuntos(leido({ cuit_comercio: undefined }), guardado)).toBeNull();
  });
});
