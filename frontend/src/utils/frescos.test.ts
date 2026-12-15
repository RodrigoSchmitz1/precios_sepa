import { describe, expect, it } from "vitest";
import type { AlimentoFresco } from "../types";
import { conMasFibra, fraseDeDesperdicio, gramosConDesperdicio, kcalDeUnidad } from "./frescos";

const banana: AlimentoFresco = {
  clave: "banana",
  nombre: "Banana",
  grupo: "Frutas",
  desperdicio: { porcentaje: 36, que: "cáscara" },
  crudo: { kcal: 89, proteinas: 1.1, unidades: [{ nombre: "1 mediana", gramos: 118 }] },
};

describe("frutas y verduras", () => {
  it("una banana mediana pesa unos 184 g con cáscara", () => {
    expect(gramosConDesperdicio(118, banana.desperdicio)).toBe(184);
  });

  it("sin desperdicio conocido no se calcula nada", () => {
    expect(gramosConDesperdicio(118, undefined)).toBeNull();
    expect(gramosConDesperdicio(118, { porcentaje: 100 })).toBeNull();
  });

  it("las kcal de una banana mediana", () => {
    expect(kcalDeUnidad(banana)).toEqual({ nombre: "1 mediana", kcal: 105 });
    expect(kcalDeUnidad({ ...banana, crudo: { kcal: 89, proteinas: 1.1 } })).toBeNull();
  });

  it("la fruta con más fibra cada 100 g y la frase del desperdicio", () => {
    const frambuesa: AlimentoFresco = { ...banana, clave: "frambuesa", nombre: "Frambuesa", crudo: { kcal: 52, proteinas: 1.2, fibra: 6.5 } };
    const bananaConFibra = { ...banana, crudo: { ...banana.crudo, fibra: 2.6 } };
    expect(conMasFibra([bananaConFibra, frambuesa], "Frutas")?.clave).toBe("frambuesa");
    expect(conMasFibra([bananaConFibra], "Verduras")).toBeNull();
    expect(fraseDeDesperdicio({ porcentaje: 36, que: "cáscara" })).toBe("Se tira el 36%: cáscara");
  });
});
