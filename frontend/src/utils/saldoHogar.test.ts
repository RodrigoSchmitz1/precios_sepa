import { describe, expect, it } from "vitest";
import type { Gasto } from "../types";
import { fraseDeLoQuePuso, frasesDelSaldo, partesDelGasto, saldoDelHogar, saldoDelMes, type Miembro, type PagoEntreMiembros } from "./saldoHogar";

/* Saldo del hogar (openspec gastos-compartidos, sección 2). */

const RO: Miembro = { uid: "ro", nombre: "Rodrigo" };
const SO: Miembro = { uid: "so", nombre: "Sofía" };
const sinNbsp = (t: string[]) => t.map((x) => x.replaceAll(String.fromCharCode(160), " "));

let n = 0;
const gasto = (pago_de: string, total: number, fecha = "2026-12-05", reparto: Record<string, number> | null = null): Gasto => ({
  id: `g${n++}`, origen: "mano", cadena: "Coto", cadenas_sepa: [], sucursal: null, fecha, comprobante: null, total,
  lineas: [], descuentos: [], creado: n, pago_de, reparto,
});
const pago = (de: string, a: string, monto: number, fecha = "2026-12-20"): PagoEntreMiembros => ({ id: `p${n++}`, de, a, monto, fecha, creado: n });

describe("saldo del hogar", () => {
  it("de dos: Sofía le debe $ 12.300 a Rodrigo", () => {
    const s = saldoDelHogar([gasto("ro", 40000), gasto("so", 15400)], [], [RO, SO]);
    expect(sinNbsp(frasesDelSaldo(s))).toEqual(["Sofía le debe $ 12.300 a Rodrigo"]);
    expect(s.miembros.map((m) => [m.puso, m.leTocaba, m.neto])).toEqual([[40000, 27700, 12300], [15400, 27700, -12300]]);
  });

  it("de tres: la menor cantidad de pagos", () => {
    const miembros = [{ uid: "a", nombre: "Ana" }, { uid: "b", nombre: "Beto" }, { uid: "c", nombre: "Caro" }];
    const s = saldoDelHogar([gasto("a", 30000)], [], miembros);
    expect(sinNbsp(frasesDelSaldo(s))).toEqual(["Beto le paga $ 10.000 a Ana", "Caro le paga $ 10.000 a Ana"]);
  });

  it("Saldamos deja a mano y la suma de los netos es cero", () => {
    const s = saldoDelHogar([gasto("ro", 40000), gasto("so", 15400)], [pago("so", "ro", 12300)], [RO, SO]);
    expect(frasesDelSaldo(s)).toEqual(["Están a mano"]);
    expect(s.aMano).toBe(true);
  });

  it("el redondeo de las partes lo absorbe quien pagó y cierra al centavo", () => {
    const tres = { a: 1, b: 1, c: 1 };
    const partes = partesDelGasto(1000, tres, "b");
    expect([...partes.values()].reduce((x, y) => x + y, 0)).toBe(1000);
    expect(partes.get("b")).toBe(334);
    // Quien pagó sin parte: el resto va a la parte más grande.
    expect(partesDelGasto(1001, { a: 50, b: 50 }, "c").get("a")).toBe(501);
    const miembros = [{ uid: "a", nombre: "Ana" }, { uid: "b", nombre: "Beto" }, { uid: "c", nombre: "Caro" }];
    const s = saldoDelHogar([gasto("b", 10), gasto("a", 0.01), gasto("c", 99.99)], [], miembros);
    expect(Math.round(s.miembros.reduce((x, m) => x + m.neto, 0) * 100)).toBe(0);
  });

  it("todo para un miembro y porcentajes", () => {
    const s = saldoDelHogar([gasto("ro", 10000, "2026-12-01", { so: 100 }), gasto("so", 10000, "2026-12-02", { ro: 70, so: 30 })], [], [RO, SO]);
    // Sofía debe 10.000 del primero; Rodrigo le debe 7.000 del segundo.
    expect(sinNbsp(frasesDelSaldo(s))).toEqual(["Sofía le debe $ 3.000 a Rodrigo"]);
  });

  it("un ex miembro sigue en el saldo y no entra en los repartos nuevos", () => {
    const ex = { uid: "ex", nombre: "Ex miembro", ex: true };
    const s = saldoDelHogar([gasto("ex", 20000, "2026-11-01", { ex: 50, ro: 50 }), gasto("ro", 10000)], [], [RO, ex]);
    // Rodrigo le debía 10.000 al ex; el gasto nuevo es todo de Rodrigo.
    expect(s.miembros.find((m) => m.uid === "ex")!.neto).toBe(10000);
    expect(sinNbsp(frasesDelSaldo(s))).toEqual(["Rodrigo le debe $ 10.000 a Ex miembro"]);
  });

  it("los gastos sin quién pagó (personales) no cuentan", () => {
    const personal = { ...gasto("ro", 99999), pago_de: undefined };
    expect(saldoDelHogar([personal], [], [RO, SO]).aMano).toBe(true);
  });
});

describe("saldo del mes", () => {
  const gastos = [gasto("ro", 10000, "2026-11-10"), gasto("ro", 40000, "2026-12-03"), gasto("so", 15400, "2026-12-15")];

  it("diciembre con lo que venía de noviembre", () => {
    const mes = saldoDelMes(gastos, [RO, SO], "2026-12");
    expect(sinNbsp([fraseDeLoQuePuso(mes)])).toEqual(["Rodrigo puso $ 40.000 y Sofía $ 15.400; a cada uno le tocaba $ 27.700"]);
    expect(sinNbsp(frasesDelSaldo(mes))).toEqual(["Sofía le debe $ 12.300 a Rodrigo"]);
    expect(sinNbsp(frasesDelSaldo(saldoDelHogar(gastos, [], [RO, SO])))).toEqual(["Sofía le debe $ 17.300 a Rodrigo"]);
  });

  it("saldar no cambia el mes", () => {
    const pagos = [pago("so", "ro", 17300, "2026-12-28")];
    expect(saldoDelHogar(gastos, pagos, [RO, SO]).aMano).toBe(true);
    expect(sinNbsp(frasesDelSaldo(saldoDelMes(gastos, [RO, SO], "2026-12")))).toEqual(["Sofía le debe $ 12.300 a Rodrigo"]);
  });

  it("partes distintas lo dicen por miembro", () => {
    const mes = saldoDelMes([gasto("ro", 10000, "2026-12-01", { ro: 70, so: 30 })], [RO, SO], "2026-12");
    expect(sinNbsp([fraseDeLoQuePuso(mes)])).toEqual(["Rodrigo puso $ 10.000 y Sofía $ 0; le tocaba $ 7.000 a Rodrigo y $ 3.000 a Sofía"]);
  });

  it("con uno solo no dice 'a cada uno'", () => {
    const mes = saldoDelMes([gasto("ro", 55000, "2026-12-01", { ro: 100 })], [RO], "2026-12");
    expect(sinNbsp([fraseDeLoQuePuso(mes)])).toEqual(["Rodrigo puso $ 55.000"]);
  });
});
