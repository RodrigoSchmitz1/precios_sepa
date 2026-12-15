import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aCada100, CANTIDADES, describirPorcion, formatearCantidad, gramosDeUnidades, frasesDeMeta, fuenteDe, leerGramos, totalDelDia, valoresPorGramos, validarTabla } from "./comidas";

/* Las cuentas de Mis comidas (openspec registro-de-comidas). */

const UMBRALES = { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 };
const SUPREMA_COCIDA = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };

describe("validarTabla, con los mismos casos que api/nutricion.py", () => {
  const casos: { caso: string; tabla: Record<string, number>; valida: boolean }[] = JSON.parse(
    readFileSync("../api/fixtures/validacion_tablas.json", "utf-8"),
  );
  it.each(casos)("$caso", ({ tabla, valida }) => {
    expect(validarTabla(tabla, UMBRALES) === null).toBe(valida);
  });

  it("dice que las calorías no cierran", () => {
    expect(validarTabla({ kcal: 50, proteinas: 20, hidratos: 0, grasas: 10 }, UMBRALES)).toBe(
      "Las calorías no cierran con las proteínas, los hidratos y las grasas.",
    );
  });
});

describe("cantidades", () => {
  it("una suprema cocida de 150 g", () => {
    const v = valoresPorGramos(SUPREMA_COCIDA, 150);
    expect(Math.round(v.kcal)).toBe(248);
    expect(v.proteinas).toBe(46.5);
  });

  it("una barra por porción de 25 g", () => {
    expect(aCada100({ kcal: 100, proteinas: 5, hidratos: 12, grasas: 3.5 }, 25)).toEqual({ kcal: 400, proteinas: 20, hidratos: 48, grasas: 14 });
  });

  it.each([["0", null], ["5000", null], ["", null], ["12,5", null], ["-3", null], ["1", 1], ["2000", 2000], ["150", 150]])(
    "gramos %j",
    (texto, gramos) => expect(leerGramos(texto as string)).toBe(gramos),
  );

  it("el total del día suma cada anotación", () => {
    const total = totalDelDia([
      { por100: SUPREMA_COCIDA, gramos: 150 },
      { por100: { kcal: 60, proteinas: 3 }, gramos: 200 },
    ]);
    expect(total).toEqual({ kcal: 367.5, proteinas: 52.5, hidratos: 0, grasas: expect.closeTo(5.4) });
  });
});

describe("metas", () => {
  const total = { kcal: 2100, proteinas: 100, hidratos: 0, grasas: 0 };
  it("dice cuánto falta o se pasó", () => {
    expect(frasesDeMeta(total, { proteinas: 140, kcal: 2000 })).toEqual(["Te faltan 40 g de proteína", "Te pasaste 100 kcal"]);
    expect(frasesDeMeta(total, { proteinas: 100 })).toEqual(["Llegaste a tu meta de proteína"]);
  });
  it("sin metas no dice nada", () => expect(frasesDeMeta(total, {})).toEqual([]));
});

it("la fuente de una tabla de usuarios", () => {
  expect(fuenteDe("usuarios", 2)).toBe("Cargada por usuarios, coinciden 2 personas");
  expect(fuenteDe("usuarios", 1)).toBe("Cargada por usuarios, sin confirmar");
});

describe("anotar por unidad", () => {
  it("las cantidades van de media unidad a veinte", () => {
    expect(CANTIDADES[0]).toBe(0.5);
    expect(CANTIDADES[CANTIDADES.length - 1]).toBe(20);
    expect(CANTIDADES).toHaveLength(40);
  });

  it("dos bananas medianas son 236 g", () => {
    expect(gramosDeUnidades({ gramos: 118 }, 2)).toBe(236);
    expect(describirPorcion("Banana", "1 mediana", 2)).toBe("2 bananas medianas");
  });

  it("media palta son 101 g", () => {
    expect(gramosDeUnidades({ gramos: 201 }, 0.5)).toBe(101);
    expect(describirPorcion("Palta", "1 palta", 0.5)).toBe("½ palta");
  });

  it("dice cada cantidad como se dice", () => {
    expect([0.5, 1, 1.5, 2].map(formatearCantidad)).toEqual(["½", "1", "1½", "2"]);
    expect(describirPorcion("Tomate", "1 cherry", 3)).toBe("3 tomate cherry".replace("tomate", "tomates"));
    expect(describirPorcion("Limón (pulpa y jugo)", "1 limón", 2)).toBe("2 limones");
    expect(describirPorcion("Lechuga", "1 hoja grande", 4)).toBe("4 hojas grandes");
    expect(describirPorcion("Durazno", "1 mediano", 1)).toBe("1 durazno mediano");
    expect(describirPorcion("Morrón rojo", "1 grande", 2)).toBe("2 morrones rojos grandes");
  });
});
