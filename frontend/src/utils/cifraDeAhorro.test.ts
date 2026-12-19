import { describe, expect, it } from "vitest";
import type { CanastaPorCadena } from "../types";
import { cifraDeAhorro } from "./cifraDeAhorro";

const canasta = (ambito: "zona" | "pais", ...totales: [string, number][]) =>
  ({ ambito, cadenas: totales.map(([cadena, total]) => ({ cadena, total })), categorias_comparadas: ["Pan", "Arroz"], total_categorias: 2 }) as unknown as CanastaPorCadena;

const BASE = {
  ahorroDelMes: 0,
  zonaSabida: true,
  cadenasZona: ["Dia", "Coto"] as string[] | null,
  hayLista: false,
  completas: null,
  canasta: canasta("zona", ["Coto", 236120], ["Día", 200000]),
};

describe("cifraDeAhorro", () => {
  it("con ahorro en el mes, dice lo ahorrado aunque no haya zona", () => {
    expect(cifraDeAhorro({ ...BASE, cadenasZona: null, ahorroDelMes: 23000 })).toEqual({ tipo: "ahorraste", monto: 23000 });
  });

  it("sin lista, la canasta mensual dividida 4,3, más barata contra más cara", () => {
    expect(cifraDeAhorro(BASE)).toEqual({
      tipo: "podes",
      base: "canasta",
      monto: 8400,
      barata: { cadena: "Día", total: 46512 },
      cara: { cadena: "Coto", total: 54912 },
    });
  });

  it("si no entran todas las categorías de la canasta, lo informa", () => {
    const parcial = { ...BASE.canasta, total_categorias: 32 };
    expect(cifraDeAhorro({ ...BASE, canasta: parcial })).toMatchObject({ categorias: { comparadas: 2, total: 32 } });
  });

  it("con lista, la más cara contra la más barata, sin dividir", () => {
    const completas = [
      { cadena: "Market", total: 56767 },
      { cadena: "Día", total: 54619 },
      { cadena: "Coto", total: 61000 },
    ];
    expect(cifraDeAhorro({ ...BASE, hayLista: true, completas })).toMatchObject({ base: "lista", monto: 6381 });
  });

  it("sin zona no compara", () => {
    expect(cifraDeAhorro({ ...BASE, cadenasZona: null })).toEqual({ tipo: "sin_zona" });
  });

  it.each([
    ["una sola cadena cerca", { cadenasZona: ["Dia"] }],
    ["canasta del país", { canasta: canasta("pais", ["Maxi", 1000], ["Día", 2000]) }],
    ["sin canasta", { canasta: null }],
    ["lista completa en una sola cadena", { hayLista: true, completas: [{ cadena: "Día", total: 100 }] }],
    ["lista que no se pudo cotizar", { hayLista: true, completas: [] }],
    ["las dos cuestan lo mismo", { canasta: canasta("zona", ["Coto", 100], ["Día", 100]) }],
  ])("%s: sin cifra", (_caso, cambio) => {
    expect(cifraDeAhorro({ ...BASE, ...cambio })).toEqual({ tipo: "sin_cifra" });
  });

  it.each([
    ["no se sabe la zona", { zonaSabida: false }],
    ["la canasta no llegó", { canasta: undefined }],
    ["la lista no llegó", { hayLista: true, completas: null }],
  ])("mientras %s, cargando", (_caso, cambio) => {
    expect(cifraDeAhorro({ ...BASE, ...cambio })).toEqual({ tipo: "cargando" });
  });
});
