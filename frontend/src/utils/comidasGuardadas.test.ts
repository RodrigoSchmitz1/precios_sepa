// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  borrarTodo,
  correrDia,
  estadoRecordado,
  fechaLocal,
  guardarDias,
  guardarMetas,
  guardarTuPrecio,
  leerTuPrecio,
  guardarComidasGuardadas,
  leerComidasGuardadas,
  leerDias,
  MAX_COMIDAS_GUARDADAS,
  MAX_PARTES_POR_COMIDA,
  sumarComidaGuardada,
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

describe("momento y comidas guardadas", () => {
  it("una anotación v1 sin momento se lee igual", () => {
    window.localStorage.setItem("changuito.comidas.v1", JSON.stringify({ "2026-12-01": [cena] }));
    expect(leerDias()["2026-12-01"][0]).toEqual(cena);
    expect(leerDias()["2026-12-01"][0].momento).toBeUndefined();
  });
  it("una con momento también", () => {
    guardarDias({ "2026-12-01": [{ ...cena, momento: "cena" }] });
    expect(leerDias()["2026-12-01"][0].momento).toBe("cena");
  });
  it("guarda una comida con una copia de los valores y la lee", () => {
    const r = sumarComidaGuardada([], " Mi cena ", [{ ...cena, momento: "cena" }]);
    if (!("comidas" in r)) throw new Error(r.motivo);
    expect(r.comidas[0].nombre).toBe("Mi cena");
    expect(r.comidas[0].partes[0].por100).toEqual(cena.por100);
    guardarComidasGuardadas(r.comidas);
    expect(leerComidasGuardadas()).toEqual(r.comidas);
  });
  it("respeta los topes de 50 comidas y 20 partes", () => {
    const partes = Array.from({ length: MAX_PARTES_POR_COMIDA + 1 }, () => cena);
    expect(sumarComidaGuardada([], "x", partes)).toHaveProperty("motivo");
    const llenas = Array.from({ length: MAX_COMIDAS_GUARDADAS }, (_, i) => ({ id: String(i), nombre: "c", partes: [cena] }));
    expect(sumarComidaGuardada(llenas, "otra", [cena])).toHaveProperty("motivo");
    expect(sumarComidaGuardada([], "  ", [cena])).toHaveProperty("motivo");
  });
  it("borrar todo las borra", () => {
    guardarComidasGuardadas([{ id: "1", nombre: "x", partes: [cena] }]);
    borrarTodo();
    expect(leerComidasGuardadas()).toEqual([]);
  });
});

describe("Tu precio (openspec cuanto-te-cuesta-comer)", () => {
  it("se recuerda por alimento y se puede editar", () => {
    expect(leerTuPrecio()).toEqual({});
    guardarTuPrecio("corte|nalga", 14000);
    guardarTuPrecio("corte|nalga", 15000);
    expect(leerTuPrecio()["corte|nalga"].precio_kg).toBe(15000);
  });

  it("las anotaciones de antes, sin costo, se leen igual", () => {
    guardarDias({ "2026-12-01": [cena] });
    expect(leerDias()["2026-12-01"][0].costo).toBeUndefined();
  });

  it("borrar todo lo borra", () => {
    guardarTuPrecio("corte|nalga", 14000);
    borrarTodo();
    expect(leerTuPrecio()).toEqual({});
  });
});
