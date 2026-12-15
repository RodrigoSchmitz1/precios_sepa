// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  borrarTodo,
  correrDia,
  estadoRecordado,
  fechaLocal,
  guardarDias,
  guardarMetas,
  leerDias,
  leerMetas,
  leerPropios,
  recordarEstado,
  type Anotacion,
} from "./comidasGuardadas";

/* Lo guardado de Mis comidas (openspec registro-de-comidas). */

const cena: Anotacion = { id: "1", nombre: "Nalga", origen: "corte", gramos: 200, por100: { kcal: 180, proteinas: 30 } };

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  borrarTodo();
});

describe("el día del teléfono", () => {
  it("a las 23:30 en la Argentina sigue siendo hoy", () => {
    vi.stubEnv("TZ", "America/Argentina/Buenos_Aires");
    expect(fechaLocal(new Date("2026-12-16T02:30:00Z"))).toBe("2026-12-15");
  });

  it("corre de a un día cruzando meses", () => {
    expect(correrDia("2026-12-01", -1)).toBe("2026-11-30");
    expect(correrDia("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("guardar", () => {
  it("anotaciones, metas y estado por corte", () => {
    expect(guardarDias({ "2026-12-15": [cena], "2026-12-14": [] })).toBe(true);
    expect(leerDias()).toEqual({ "2026-12-15": [cena] });
    guardarMetas({ proteinas: 140 });
    expect(leerMetas()).toEqual({ proteinas: 140 });
    recordarEstado("vaca-vacio", "cocido");
    expect(estadoRecordado("vaca-vacio")).toBe("cocido");
    expect(estadoRecordado("vaca-lomo")).toBeNull();
  });

  it("lo roto no rompe la página", () => {
    window.localStorage.setItem("changuito.comidas.v1", "{no es json");
    window.localStorage.setItem("changuito.comidas.propios.v1", '{"a":1}');
    expect(leerDias()).toEqual({});
    expect(leerPropios()).toEqual([]);
  });

  it("en incógnito avisa y lo recuerda durante la visita", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(guardarDias({ "2026-12-15": [cena] })).toBe(false);
    expect(leerDias()).toEqual({ "2026-12-15": [cena] });
  });

  it("borrar todo deja vacío", () => {
    guardarDias({ "2026-12-15": [cena] });
    guardarMetas({ kcal: 2000 });
    borrarTodo();
    expect([leerDias(), leerMetas()]).toEqual([{}, {}]);
  });
});
