import { describe, expect, it } from "vitest";
import { interpretarGasto } from "./gastoDictado";

describe("un gasto dictado", () => {
  it.each([
    ["nafta 42 mil", 42000, "Nafta"],
    ["nafta, cuarenta y dos mil", 42000, "Nafta"],
    ["cuarenta y dos mil de nafta", 42000, "Nafta"],
    ["$ 42.000 nafta", 42000, "Nafta"],
    ["súper $96.400", 96400, "Súper"],
    ["42.000 pesos de alojamiento", 42000, "Alojamiento"],
    ["un millón doscientos mil la cabaña", 1200000, "Cabaña"],
    ["la cabaña un millón y medio", 1500000, "Cabaña"],
    ["medio millón de alojamiento", 500000, "Alojamiento"],
    ["mil quinientos de hielo", 1500, "Hielo"],
    ["2 pizzas 15000", 15000, "2 pizzas"],
    ["dos pizzas quince mil", 15000, "Dos pizzas"],
    ["un asado de treinta y cinco mil quinientos", 35500, "Asado"],
    ["gasté veinte lucas en la salida", 20000, "Salida"],
    ["excursión ciento veinte mil", 120000, "Excursión"],
    ["peaje 850", 850, "Peaje"],
    ["42 mil", 42000, ""],
    ["cena en lo de Tito 18 mil 500", 18500, "Cena en lo de Tito"],
  ])("«%s»", (dicho, monto, descripcion) => {
    expect(interpretarGasto(dicho as string)).toEqual({ monto, descripcion });
  });

  it.each([
    ["la cabaña", "Cabaña"],
    ["dos pizzas", "Dos pizzas"],
    ["medio kilo de helado", "Medio kilo de helado"],
    ["", ""],
  ])("sin monto: «%s»", (dicho, descripcion) => {
    expect(interpretarGasto(dicho)).toEqual({ monto: null, descripcion });
  });
});
