// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { gastoNoSuper, guardarGastos, leerGastos, MAXIMO_GASTOS } from "./gastos";
import { guardarCuenta, leerPendientes, type EstadoCuenta } from "./sincronizar";
import { conHogarPorDefecto, sumarGastoDesdeAfuera } from "./sumarGasto";

const CUENTA: EstadoCuenta = {
  uid: "u1",
  nombre: "Rodrigo",
  espacio: "personal-u1",
  espacio_personal: "personal-u1",
  hogar: null,
  ultima_version: 0,
  ultima_vez: null,
  estudios: { acepta: false, version: null, fecha: null, vigente: false },
  version_texto_estudios: "1",
};

beforeEach(() => window.localStorage.clear());

describe("Sumar un gasto desde otra pantalla", () => {
  it("sin cuenta lo guarda y no deja pendientes", () => {
    const r = sumarGastoDesdeAfuera(gastoNoSuper("alquiler", "2026-12-01", 300000, null), null, 5);
    expect(r.ok).toBe(true);
    expect(leerGastos()).toHaveLength(1);
    expect(leerGastos()[0].actualizado).toBe(5);
    expect(leerPendientes()).toEqual([]);
  });

  it("con cuenta sin hogar queda pendiente en el espacio actual y sin reparto", () => {
    guardarCuenta(CUENTA);
    const r = sumarGastoDesdeAfuera(gastoNoSuper("alquiler", "2026-12-01", 300000, null), CUENTA);
    if (!r.ok) throw new Error("no entró");
    expect(r.gasto.pago_de).toBeUndefined();
    expect(leerPendientes()).toEqual([{ espacio: "personal-u1", id: r.gasto.id, tipo: "gasto", borrado: false }]);
  });

  it("respeta quién pagó si el gasto ya lo trae", () => {
    const hogar = { ...CUENTA, hogar: { id: "h", miembros: [{ uid: "u1", nombre: "R" }, { uid: "u2", nombre: "A" }] } };
    const g = { ...gastoNoSuper("alquiler", "2026-12-01", 1000, null), pago_de: "u2", reparto: { u2: 100 } };
    expect(conHogarPorDefecto(g, hogar)).toBe(g);
  });

  it("con Mis gastos lleno avisa y no guarda", () => {
    guardarGastos(Array.from({ length: MAXIMO_GASTOS }, (_, i) => ({ ...gastoNoSuper("alquiler", "2026-12-01", 1, null), id: `g${i}` })));
    expect(sumarGastoDesdeAfuera(gastoNoSuper("alquiler", "2026-12-01", 1, null), null)).toEqual({ ok: false, motivo: "lleno" });
  });
});
