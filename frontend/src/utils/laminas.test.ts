// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { Gasto } from "../types";
import { armarLaminas } from "./laminas";

let n = 0;
const gasto = (extra: Partial<Gasto> & { total: number }): Gasto => ({
  id: `g${++n}`,
  origen: "mano",
  cadena: "Coto",
  cadenas_sepa: [],
  sucursal: null,
  fecha: "2026-12-10",
  comprobante: null,
  lineas: [],
  descuentos: [],
  creado: n,
  ...extra,
});
const fuera = (rubro: string, total: number) => gasto({ rubro, total, cadena: "" });
const ticket = (lineas: [string, number][]) =>
  gasto({
    origen: "foto",
    total: lineas.reduce((s, [, importe]) => s + importe, 0),
    lineas: lineas.map(([categoria, importe]) => ({ id_producto: null, descripcion: categoria, nombre: null, categoria, cantidad: 1, importe }) as Gasto["lineas"][number]),
  });
const RUBROS = { Fideos: "Almacén", Leche: "Lácteos", Gaseosas: "Bebidas" };

beforeEach(() => localStorage.clear());

const resumen = (gastos: Gasto[], rubros: Record<string, string> | null = RUBROS) =>
  armarLaminas(gastos, rubros).map((l) => [l.nombre, l.total, Math.round(l.parte * 100)]);

describe("la pila de rubros", () => {
  it("alquiler, súper y salidas, de mayor a menor", () => {
    expect(resumen([gasto({ total: 300000 }), fuera("salidas", 100000), fuera("alquiler", 600000)])).toEqual([
      ["Alquiler y expensas", 600000, 60],
      ["Súper", 300000, 30],
      ["Salidas", 100000, 10],
    ]);
  });

  it("solo súper: por rubro de producto, con lo que no tiene detalle aparte", () => {
    const laminas = armarLaminas([ticket([["Fideos", 3000], ["Leche", 2000]]), ticket([["Gaseosas", 1000]]), gasto({ total: 500 })], RUBROS);
    expect(laminas.map((l) => [l.nombre, l.total])).toEqual([["Almacén", 3000], ["Lácteos", 2000], ["Bebidas", 1000], ["Sin detalle", 500]]);
    expect(laminas.reduce((s, l) => s + l.total, 0)).toBe(6500);
    expect(laminas[3].gastos).toHaveLength(1);
  });

  it("solo un monto a mano: una sola lámina de súper", () => {
    expect(resumen([gasto({ total: 20000 })])).toEqual([["Súper", 20000, 100]]);
  });

  it("con un solo rubro de producto conocido, o sin el mapa, una sola de súper", () => {
    expect(resumen([ticket([["Fideos", 3000], ["Rarezas", 100]])])).toEqual([["Súper", 3100, 100]]);
    expect(resumen([ticket([["Fideos", 3000], ["Leche", 2000]])], null)).toEqual([["Súper", 5000, 100]]);
  });

  it("un rubro que ya no está en la lista va con Otros gastos", () => {
    expect(resumen([fuera("propio-borrado", 100), fuera("otros", 50)])).toEqual([["Otros gastos", 150, 100]]);
  });

  it("sin gastos no hay láminas", () => {
    expect(armarLaminas([], RUBROS)).toEqual([]);
  });
});

describe("hasta ocho láminas", () => {
  const claves = ["alquiler", "servicios", "delivery", "salidas", "transporte", "salud", "hogar", "mascotas", "carniceria", "verduleria", "otros"];
  const doce = [...claves.map((c, i) => fuera(c, 100000 - i * 1000)), gasto({ total: 10 })];

  it("doce rubros: Súper conserva la suya y Otros rubros junta los 5 más chicos", () => {
    const laminas = armarLaminas(doce, RUBROS);
    expect(laminas).toHaveLength(8);
    expect(laminas.map((l) => l.nombre)).toContain("Súper");
    const otros = laminas.find((l) => l.nombre === "Otros rubros")!;
    expect(otros.juntos).toHaveLength(5);
    expect(otros.gastos).toHaveLength(5);
    expect(laminas.reduce((s, l) => s + l.total, 0)).toBe(doce.reduce((s, g) => s + g.total, 0));
  });

  it("no repite color y el súper es el violeta", () => {
    const laminas = armarLaminas(doce, RUBROS);
    expect(new Set(laminas.map((l) => l.tono)).size).toBe(8);
    expect(laminas.find((l) => l.nombre === "Súper")!.tono).toBe("violeta");
  });

  it("dos rubros con el mismo color preferido: el menor toma otro", () => {
    const [a, b] = armarLaminas([fuera("salidas", 200), fuera("delivery", 100)], RUBROS);
    expect(a.tono).toBe("coral");
    expect(b.tono).not.toBe("coral");
    expect(b.tono).not.toBe("violeta");
  });
});
