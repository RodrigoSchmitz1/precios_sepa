import { describe, expect, it } from "vitest";
import type { Gasto } from "../types";
import { LINEAS_ANIMADAS, MAXIMO_LECTURA_MS, duracionDeLectura, filasDelGrafico } from "./resultadoTicket";

const gasto = (cadena: string, pagado = 36000, conComparacion = true): Gasto => ({
  id: "g", origen: "foto", cadena: cadena.toUpperCase(), cadenas_sepa: [cadena], sucursal: null, fecha: "2026-12-19", comprobante: null, total: pagado,
  lineas: [], descuentos: [], creado: 1,
  comparacion: conComparacion
    ? { cara: { cadena: "Vea", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado, productos: 1, productos_del_ticket: 1 }
    : undefined,
});
const corto = (g: Gasto) => filasDelGrafico(g).map((f) => [f.cadena, f.total, f.tono]);

describe("las filas del gráfico del ticket", () => {
  it("con el ticket en el medio van tres, con largo desde cero", () => {
    expect(corto(gasto("Carrefour"))).toEqual([["Vea", 39500, "cara"], ["Carrefour", 36000, "ticket"], ["Coto", 33700, "barata"]]);
    expect(filasDelGrafico(gasto("Carrefour")).map((f) => f.largo)).toEqual([1, 36000 / 39500, 33700 / 39500]);
  });
  it("en la más barata va una sola vez, con lo que figura en el ticket", () => {
    expect(corto(gasto("Coto", 33700))).toEqual([["Vea", 39500, "cara"], ["Coto", 33700, "ticket"]]);
  });
  it("en la más cara va una sola vez", () => {
    expect(corto(gasto("Vea", 39500))).toEqual([["Vea", 39500, "ticket"], ["Coto", 33700, "barata"]]);
  });
  it("sin comparación no hay filas", () => {
    expect(filasDelGrafico(gasto("Coto", 1, false))).toEqual([]);
  });
});

describe("la duración de la lectura", () => {
  it("nunca pasa de 2 segundos", () => {
    expect(MAXIMO_LECTURA_MS).toBe(2000);
    for (const n of [1, 3, LINEAS_ANIMADAS, 20, 60, 500]) expect(duracionDeLectura(n)).toBeLessThanOrEqual(MAXIMO_LECTURA_MS);
  });
});
