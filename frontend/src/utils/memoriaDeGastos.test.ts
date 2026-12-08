import { describe, expect, it } from "vitest";
import type { Gasto } from "../types";
import { gastoAMano, gastoNoSuper } from "./gastos";
import { SUPER, memoriaDeGastos, normalizarTexto, recuerdoDe, ultimosParaRepetir } from "./memoriaDeGastos";

/* Carga rapida en Mis gastos (openspec carga-rapida-en-gastos). */

const noSuper = (rubro: string, desc: string, total: number, creado: number): Gasto => gastoNoSuper(rubro, "2026-11-05", total, desc, creado);
const deSuper = (cadena: string, total: number, creado: number): Gasto => gastoAMano(cadena, "2026-11-05", total, creado);

describe("normalizarTexto", () => {
  it("saca tildes, mayúsculas y espacios de más", () => {
    expect(normalizarTexto("  La  Anónima ")).toBe("la anonima");
  });
});

describe("memoriaDeGastos", () => {
  it("Edenor vuelve a Servicios con el último monto", () => {
    const m = memoriaDeGastos([noSuper("servicios", "Edenor", 18500, 1)]);
    expect(recuerdoDe(m, "edenor")).toEqual({ rubro: "servicios", texto: "Edenor", total: 18500 });
  });

  it("gana el gasto más reciente", () => {
    const m = memoriaDeGastos([deSuper("Farmacity", 9000, 2), noSuper("salud", "Farmacity", 5000, 1)]);
    expect(recuerdoDe(m, "FARMACITY")?.rubro).toBe(SUPER);
  });

  it("un súper conocido que nunca se anotó cuenta como súper, sin monto", () => {
    expect(recuerdoDe(memoriaDeGastos([]), "dia")).toEqual({ rubro: SUPER, texto: "Día", total: null });
  });

  it("un gasto sin texto no cuenta, y algo nuevo no se recuerda", () => {
    const m = memoriaDeGastos([gastoNoSuper("salidas", "2026-11-05", 100, null, 1)]);
    expect(recuerdoDe(m, "")).toBeNull();
    expect(recuerdoDe(m, "cine")).toBeNull();
  });
});

describe("ultimosParaRepetir", () => {
  it("los últimos a mano sin repetir rubro y texto, sin fotos ni fijos", () => {
    const foto = { ...deSuper("Coto", 1, 10), origen: "foto" as const };
    const fijo = { ...noSuper("alquiler", "Depto", 450000, 9), fijo: "x" };
    const gastos = [
      noSuper("delivery", "Pedidos Ya", 12000, 1),
      noSuper("delivery", "pedidos ya", 13000, 5),
      deSuper("Coto", 30000, 4),
      noSuper("salidas", "Cine", 8000, 3),
      noSuper("salud", "Farmacia", 4000, 2),
      foto,
      fijo,
    ];
    expect(ultimosParaRepetir(gastos).map((g) => [g.total, g.creado])).toEqual([
      [13000, 5],
      [30000, 4],
      [8000, 3],
    ]);
  });

  it("sin gastos a mano no hay nada para repetir", () => {
    expect(ultimosParaRepetir([{ ...deSuper("Coto", 1, 1), origen: "foto" }])).toEqual([]);
  });
});
