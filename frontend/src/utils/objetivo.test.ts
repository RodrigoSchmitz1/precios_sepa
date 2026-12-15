import { describe, expect, it } from "vitest";
import { correrDia, type Anotacion, type Dias } from "./comidasGuardadas";
import {
  ajusteDeMeta,
  fraseDeRitmo,
  gastoEstimado,
  gastoReal,
  leerPeso,
  llegada,
  metasSugeridas,
  ritmo,
  tendencia,
  type Perfil,
} from "./objetivo";

/* openspec objetivo-y-progreso: los ejemplos del spec. */

const HOMBRE: Perfil = { sexo: "hombre", nacimiento: 1996, altura: 180, actividad: 2, objetivo: "bajar" };
const ANIO = 2026;
const HOY = "2026-12-15";

const pesosDesde = (ultimos: number[], hasta = HOY) => Object.fromEntries(ultimos.map((kg, i) => [correrDia(hasta, i - (ultimos.length - 1)), kg]));
const comida = (kcal: number): Anotacion[] => [{ id: "x", nombre: "Algo", origen: "propio", gramos: 100, por100: { kcal, proteinas: 0, hidratos: 0, grasas: 0 } }];

describe("metas sugeridas", () => {
  it("hombre de 30, 180 cm, 80 kg, actividad moderada, bajar: gasto 2.759 y 2.207 kcal", () => {
    expect(gastoEstimado(HOMBRE, 80, ANIO)).toBe(2759);
    const s = metasSugeridas(HOMBRE, 80, ANIO);
    expect(s).toMatchObject({ motivo: null, gasto: 2759, kcal: 2207, proteinas: 128, limitada: false });
    if (s.motivo === null) expect(s.hidratos * 4 + s.proteinas * 4 + s.grasas * 9).toBeGreaterThan(2200);
  });

  it("mantener no cambia el gasto y subir suma 10%", () => {
    expect(metasSugeridas({ ...HOMBRE, objetivo: "mantener" }, 80, ANIO)).toMatchObject({ kcal: 2759 });
    expect(metasSugeridas({ ...HOMBRE, objetivo: "subir" }, 80, ANIO)).toMatchObject({ kcal: 3035 });
  });

  it("nunca baja del minimo: 1.500 en hombres y 1.200 en mujeres", () => {
    const chico: Perfil = { ...HOMBRE, altura: 150, actividad: 0 };
    expect(metasSugeridas(chico, 45, ANIO)).toMatchObject({ kcal: 1500, limitada: true });
    const mujer: Perfil = { sexo: "mujer", nacimiento: 1950, altura: 145, actividad: 0, objetivo: "bajar" };
    expect(metasSugeridas(mujer, 45, ANIO)).toMatchObject({ kcal: 1200, limitada: true });
  });

  it("no propone bajar mas de 1% del peso por semana", () => {
    // 45 kg, muy activo: -20% serian 0,5 kg por semana, mas del 1% de 45 kg (0,45 kg).
    const s = metasSugeridas({ ...HOMBRE, altura: 190, actividad: 4 }, 45, ANIO);
    if (s.motivo !== null) throw new Error("debia sugerir");
    expect(((s.gasto - s.kcal) * 7) / 7700).toBeLessThanOrEqual(0.45 + 0.01);
    expect(s.limitada).toBe(true);
  });

  it("menores de 18, embarazo y lactancia no tienen sugerencia", () => {
    expect(metasSugeridas({ ...HOMBRE, nacimiento: 2010 }, 60, ANIO)).toEqual({ motivo: "menor" });
    expect(metasSugeridas({ ...HOMBRE, nacimiento: 2009 }, 60, ANIO)).toEqual({ motivo: "menor" });
    expect(metasSugeridas({ ...HOMBRE, nacimiento: 2008 }, 60, ANIO)).toMatchObject({ motivo: null });
    expect(metasSugeridas({ ...HOMBRE, embarazo_lactancia: true }, 60, ANIO)).toEqual({ motivo: "embarazo_lactancia" });
  });
});

describe("peso", () => {
  it("un dia aislado: la tendencia de los ultimos 7 es 79,9", () => {
    const pesos = pesosDesde([80.0, 79.8, 79.9, 79.6, 79.7, 79.5, 81.0]);
    const t = tendencia(pesos);
    expect(t[HOY]).toBeCloseTo(79.93, 2);
    expect(t[HOY].toFixed(1)).toBe("79.9");
  });

  it("la tendencia usa solo los pesos anotados, no los dias", () => {
    const t = tendencia({ "2026-12-01": 80, "2026-12-10": 82 });
    expect(t["2026-12-10"]).toBe(81);
  });

  it("valida el peso de 30 a 300 con un decimal", () => {
    expect(leerPeso("79,5")).toBe(79.5);
    expect(leerPeso("29,9")).toBeNull();
    expect(leerPeso("301")).toBeNull();
    expect(leerPeso("80,55")).toBeNull();
    expect(leerPeso("abc")).toBeNull();
  });
});

describe("ritmo", () => {
  it("baja 0,5 kg por semana", () => {
    const pesos = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [correrDia(HOY, i - 14), 80 - (i * 0.5) / 7]));
    const r = ritmo(pesos);
    expect(r).not.toBeNull();
    expect(r as number).toBeCloseTo(-0.5, 2);
  });

  it("sin 14 dias de pesos no lo calcula", () => {
    expect(ritmo(pesosDesde([80, 79.9, 79.8, 79.7]))).toBeNull();
  });

  it("frase bajando con la fecha de llegada", () => {
    expect(llegada(79, 75, -0.5, HOY)).toEqual({ semanas: 8, fecha: "2027-02-09" });
    const f = fraseDeRitmo("bajar", 79, -0.5, 75, HOY);
    expect(f).toBe("Bajás 0,5 kg por semana. A este ritmo llegás a 75 kg en 8 semanas (9 de febrero de 2027).");
  });

  it("ritmo en contra: lo dice y no da fecha", () => {
    const f = fraseDeRitmo("bajar", 79, 0.3, 75, HOY);
    expect(f).toBe("Subís 0,3 kg por semana, al revés de tu objetivo de bajar.");
    expect(llegada(79, 75, 0.3, HOY)).toBeNull();
  });

  it("estable y sin datos", () => {
    expect(fraseDeRitmo("mantener", 80, 0.02, undefined, HOY)).toContain("se mantiene estable");
    expect(fraseDeRitmo("bajar", 80, null, 75, HOY)).toContain("14 días");
  });
});

describe("ajuste con tus datos", () => {
  /** 21 dias comiendo 2.200 kcal; el peso arranca en 81,0 y la tendencia termina en 79,8. */
  function veintiun(kcal = 2200) {
    const dias: Dias = {};
    const pesos: Record<string, number> = {};
    for (let i = 0; i < 21; i++) {
      const f = correrDia(HOY, i - 20);
      dias[f] = comida(kcal);
      // Los primeros 14 dias valen 81 (tendencia 81) y los ultimos 7 suman 558,6 (media 79,8).
      pesos[f] = i < 14 ? 81 : 79.8;
    }
    return { dias, pesos };
  }

  it("comiendo 2.200 y bajando 1,2 kg en 21 dias, gasta 2.640", () => {
    const { dias, pesos } = veintiun();
    const real = gastoReal(dias, pesos, HOY);
    expect(real).not.toBeNull();
    expect(real?.dias).toBe(21);
    expect(real?.promedio).toBe(2200);
    expect(real?.cambio).toBe(-1.2);
    expect(real?.gasto).toBe(2640);
  });

  it("con la meta en 2.400 propone subirla y muestra la cuenta", () => {
    const { dias, pesos } = veintiun();
    const perfil: Perfil = { ...HOMBRE, objetivo: "mantener" };
    const a = ajusteDeMeta(perfil, { kcal: 2400 }, dias, pesos, HOY, ANIO);
    expect(a?.usado).toBe(2400);
    expect(a?.real.gasto).toBe(2640);
    expect(a?.propuesta.kcal).toBe(2640);
  });

  it("dentro de 150 kcal no propone nada", () => {
    const { dias, pesos } = veintiun();
    expect(ajusteDeMeta({ ...HOMBRE, objetivo: "mantener" }, { kcal: 2550 }, dias, pesos, HOY, ANIO)).toBeNull();
  });

  it("con menos de 14 dias con peso y comidas no calcula", () => {
    const { dias, pesos } = veintiun();
    const pocos = Object.fromEntries(Object.entries(dias).slice(10));
    expect(gastoReal(pocos, pesos, HOY)).toBeNull();
    expect(gastoReal(dias, Object.fromEntries(Object.entries(pesos).slice(12)), HOY)).toBeNull();
  });

  it("los dias sin anotar no entran al promedio", () => {
    const { dias, pesos } = veintiun();
    delete dias[correrDia(HOY, -3)];
    const real = gastoReal(dias, pesos, HOY);
    expect(real?.dias).toBe(20);
    expect(real?.promedio).toBe(2200);
  });

  it("bajando no propone un deficit de mas de 1% por semana", () => {
    const { dias, pesos } = veintiun(1500);
    const a = ajusteDeMeta({ ...HOMBRE, objetivo: "bajar", sexo: "hombre" }, { kcal: 3000 }, dias, pesos, HOY, ANIO);
    expect(a?.propuesta.kcal).toBeGreaterThanOrEqual(1500);
  });
});
