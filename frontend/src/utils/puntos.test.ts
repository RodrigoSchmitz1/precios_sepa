import { describe, expect, it } from "vitest";
import type { Gasto, TicketLeido } from "../types";
import { capitalizar, nombreSegun, textoDeFalla, textoDelResultado, textoSinCuenta, ticketParaPuntos } from "./puntos";

const linea = (id: string | null, importe: number) => ({
  descripcion: "x", cantidad: 1, precio_unitario: importe, importe, codigo: null, id_producto: id, nombre: null, categoria: "Otros", vinculo: "ninguno" as const,
});
const leido = (extra: Partial<TicketLeido> = {}): TicketLeido => ({
  cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha: "2026-12-20", comprobante: "0001-00000001", cuit_comercio: "30123456789",
  cae: "71234567890123", cae_vencimiento: "2026-12-30", total: 3000, lineas: [], descuentos: [], ...extra,
});
const guardado = { fecha: "2026-12-20", total: 3000, descuentos: [{ descripcion: "promo", importe: 250.5 }, { descripcion: "otra", importe: 100 }], lineas: [linea("779", 2000), linea(null, 500), linea("780", 0)] } as unknown as Gasto;

describe("ticketParaPuntos", () => {
  it("manda solo productos vinculados con importe, sin puntos ni marcas", () => {
    const t = ticketParaPuntos(leido(), guardado)!;
    expect(t.lineas).toEqual([{ id_producto: "779", importe: 2000 }]);
    expect(Object.keys(t).sort()).toEqual(["cae", "cae_vencimiento", "comprobante", "cuit", "descuentos", "fecha", "lineas", "total"]);
  });
  it("manda la suma de los descuentos, para que las lineas brutas cierren con el total", () => {
    expect(ticketParaPuntos(leido(), guardado)!.descuentos).toBe(350.5);
  });
  it("sin CUIT, comprobante o CAE no hay nada que mandar", () => {
    expect(ticketParaPuntos(leido({ cae: null }), guardado)).toBeNull();
    expect(ticketParaPuntos(leido({ comprobante: null }), guardado)).toBeNull();
    expect(ticketParaPuntos(leido({ cuit_comercio: undefined }), guardado)).toBeNull();
  });
});

const nombre = { singular: "punto Changuito", plural: "puntos Changuito" };

describe("textos de los puntos", () => {
  it("usa el singular con 1 y el plural con el resto", () => {
    expect(nombreSegun(1, nombre)).toBe("punto Changuito");
    expect(nombreSegun(0, nombre)).toBe("puntos Changuito");
    expect(nombreSegun(2, nombre)).toBe("puntos Changuito");
    expect(textoDelResultado({ activo: true, suma: true, puntos: 1 }, nombre)).toBe("+1 punto Changuito");
    expect(textoDelResultado({ activo: true, suma: true, puntos: 12, doble: true }, nombre)).toBe("+12 puntos Changuito (doble por ser socio fundador)");
  });
  it("un nombre vacio no rompe", () => {
    expect(capitalizar("")).toBe("");
    expect(capitalizar("changos")).toBe("Changos");
  });
  it("dice por que no sumo, con el mensaje de la API si lo hay", () => {
    expect(textoDelResultado({ activo: true, suma: false, puntos: 0, mensaje: "Este ticket ya sumó puntos." }, nombre)).toBe("Este ticket ya sumó puntos.");
    expect(textoDeFalla(new Error("Los tickets de más de 30 días no suman puntos."))).toBe("Los tickets de más de 30 días no suman puntos.");
    expect(textoDeFalla("raro")).toMatch(/No pudimos sumar/);
    expect(textoDeFalla(Object.assign(new Error("x"), { motivo: "apagado" }))).toBeNull();
  });
});

describe("sin cuenta", () => {
  it("promete puntos solo donde se puede crear una cuenta (en la app de Android no)", () => {
    expect(textoSinCuenta("puntos Changuito", true)).toBe("Con una cuenta, este ticket sumaría puntos Changuito.");
    expect(textoSinCuenta("puntos Changuito", false)).toBeNull();
  });
});
