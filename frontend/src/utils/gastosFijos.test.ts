// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type { GastoFijo } from "../types";
import { gastoNoSuper } from "./gastos";
import { fechaDelMes, fijoDesdeGasto, fijosQueFaltan, fijosValidos, guardarFijos, idDelGastoFijo, leerFijos, saltearMes, sumarMeses } from "./gastosFijos";

/* Gastos fijos de cada mes (openspec carga-rapida-en-gastos). */

const fijo = (cambios: Partial<GastoFijo> = {}): GastoFijo => ({
  id: "f1",
  rubro: "alquiler",
  descripcion: "Depto",
  monto: 450000,
  dia: 10,
  desde: "2026-11",
  saltear: [],
  actualizado: 1,
  ...cambios,
});

describe("meses como texto", () => {
  it("suma meses cruzando el año", () => {
    expect(sumarMeses("2026-11", 3)).toBe("2027-02");
    expect(sumarMeses("2026-01", -1)).toBe("2025-12");
  });

  it("mes corto y febrero bisiesto", () => {
    expect(fechaDelMes("2027-02", 31)).toBe("2027-02-28");
    expect(fechaDelMes("2028-02", 31)).toBe("2028-02-29");
    expect(fechaDelMes("2026-04", 31)).toBe("2026-04-30");
    expect(fechaDelMes("2026-12", 5)).toBe("2026-12-05");
  });
});

describe("fijosQueFaltan", () => {
  it("el alquiler se anota solo el día que llega", () => {
    const primero = { ...gastoNoSuper("alquiler", "2026-11-10", 450000, "Depto"), id: idDelGastoFijo("f1", "2026-11"), fijo: "f1" };
    expect(fijosQueFaltan([fijo()], [primero], "2026-12-09")).toEqual([]);
    const faltan = fijosQueFaltan([fijo()], [primero], "2026-12-10", 7);
    expect(faltan).toHaveLength(1);
    expect(faltan[0]).toMatchObject({ id: "fijo-f1-2026-12", fijo: "f1", fecha: "2026-12-10", total: 450000, rubro: "alquiler", descripcion: "Depto", origen: "mano" });
  });

  it("vuelve después de tres meses y anota cada uno", () => {
    const f = fijo({ dia: 5, desde: "2026-09" });
    const sept = { ...gastoNoSuper("alquiler", "2026-09-05", 1, null), id: idDelGastoFijo("f1", "2026-09") };
    expect(fijosQueFaltan([f], [sept], "2026-12-07").map((g) => g.fecha)).toEqual(["2026-10-05", "2026-11-05", "2026-12-05"]);
  });

  it("como mucho los últimos 12 meses", () => {
    const faltan = fijosQueFaltan([fijo({ dia: 1, desde: "2024-01" })], [], "2026-12-07");
    expect(faltan).toHaveLength(12);
    expect(faltan[0].fecha).toBe("2026-01-01");
  });

  it("un mes salteado no vuelve y el siguiente sí", () => {
    const f = fijo({ saltear: ["2026-12"] });
    expect(fijosQueFaltan([f], [], "2027-01-10").map((g) => g.fecha)).toEqual(["2026-11-10", "2027-01-10"]);
  });

  it("dos generaciones dan los mismos ids, y quién pagó es el del fijo", () => {
    const f = fijo({ pago_de: "u1", reparto: { u1: 50, u2: 50 } });
    const a = fijosQueFaltan([f], [], "2026-12-10", 1);
    const b = fijosQueFaltan([f], [], "2026-12-10", 2);
    expect(a.map((g) => g.id)).toEqual(b.map((g) => g.id));
    expect(a[0]).toMatchObject({ pago_de: "u1", reparto: { u1: 50, u2: 50 } });
  });
});

describe("saltearMes y fijoDesdeGasto", () => {
  it("saltear recorta a 13 meses y no repite", () => {
    let f = fijo();
    for (let i = 0; i < 15; i++) f = saltearMes(f, sumarMeses("2026-01", i));
    f = saltearMes(f, "2027-03");
    expect(f.saltear).toHaveLength(13);
    expect(f.saltear[0]).toBe("2026-03");
  });

  it("el gasto que se guarda recibe el id de su mes", () => {
    const g = { ...gastoNoSuper("servicios", "2026-11-30", 18500, "Edenor"), pago_de: "u1" };
    const { fijo: f, gasto } = fijoDesdeGasto(g, 3);
    expect(f).toMatchObject({ rubro: "servicios", descripcion: "Edenor", monto: 18500, dia: 30, desde: "2026-11", saltear: [], pago_de: "u1" });
    expect(gasto.id).toBe(idDelGastoFijo(f.id, "2026-11"));
    expect(gasto.fijo).toBe(f.id);
    expect(fijosQueFaltan([f], [gasto], "2026-11-30")).toEqual([]);
  });

  it("un gasto del súper no puede ser fijo", () => {
    expect(() => fijoDesdeGasto({ ...gastoNoSuper("x", "2026-11-01", 1, null), rubro: null })).toThrow();
  });
});

describe("guardar y validar", () => {
  it("guarda, lee y descarta lo que no sirve", () => {
    guardarFijos([fijo(), { ...fijo({ id: "f2" }), dia: 0 }]);
    expect(leerFijos().map((f) => f.id)).toEqual(["f1"]);
    expect(fijosValidos([{ ...fijo(), saltear: ["2026-13", "2026-12"] }])[0].saltear).toEqual(["2026-12"]);
    expect(fijosValidos("nada")).toEqual([]);
  });
});
