import { describe, expect, it } from "vitest";
import { TINTA, colorDeEnvase, colorDeRespaldo, contraste, pintura, type Rgb } from "./colorDeMarca";

const rgb = (s: string) => s.match(/\d+/g)!.map(Number) as Rgb;
const liso = (c: Rgb) => new Uint8ClampedArray(Array.from({ length: 100 }, () => [...c, 255]).flat());

describe("el color de la marca", () => {
  it.each<[string, Rgb]>([["amarillo", [250, 210, 20]], ["blanco", [255, 255, 255]], ["negro", [0, 0, 0]], ["rojo", [215, 20, 30]], ["celeste", [110, 190, 230]], ["verde medio", [60, 160, 90]]])(
    "envase %s: el nombre se lee en todo el fondo",
    (_, color) => {
      const p = pintura(color);
      expect(contraste(rgb(p.c), rgb(p.t))).toBeGreaterThanOrEqual(4.5);
      expect(contraste(rgb(p.luz), rgb(p.t))).toBeGreaterThanOrEqual(4.5);
    },
  );
  it("un envase amarillo lleva tinta oscura", () => expect(rgb(pintura([250, 210, 20]).t)).toEqual(TINTA));
  it("saca el tono del envase y no el blanco del fondo", () => {
    const mitad = new Uint8ClampedArray([...liso([255, 255, 255]), ...liso([210, 30, 30])]);
    expect(colorDeEnvase(mitad)).toEqual([210, 30, 30]);
    expect(colorDeEnvase(liso([240, 240, 240]))).toBeNull();
  });
  it("sin foto, un color fijo por marca que se lee", () => {
    expect(colorDeRespaldo("playadito")).toEqual(colorDeRespaldo("playadito"));
    for (const id of ["a1", "b2", "c3", "d4", "e5", "f6", "g7"]) {
      const p = pintura(colorDeRespaldo(id));
      expect(contraste(rgb(p.luz), rgb(p.t))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
