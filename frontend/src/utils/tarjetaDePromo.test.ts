import { describe, expect, it } from "vitest";
import type { PromoBancaria } from "../types";
import { cierreDeHoy, mesDeEntrada, promoDeLaTarjeta, proponerEntidad } from "./tarjetaDePromo";

const ENTIDADES = ["Banco Ciudad", "Banco Credicoop", "Carrefour Banco (Cuenta Digital)", "Carrefour Banco (Tarjeta de Crédito)", "Naranja X", "Visa"];

describe("el banco que se propone por el nombre", () => {
  it("coincide sin mayúsculas ni tildes", () => {
    expect(proponerEntidad("naranja x", ENTIDADES)).toBe("Naranja X");
    expect(proponerEntidad("Visa CREDICOOP", ENTIDADES)).toBe("Banco Credicoop");
    expect(proponerEntidad("Carrefour", ENTIDADES)).toBe("Carrefour Banco (Tarjeta de Crédito)");
  });

  it("sin coincidencia no propone, y la red de pago no cuenta como banco", () => {
    expect(proponerEntidad("Visa Galicia", ENTIDADES)).toBeNull();
    expect(proponerEntidad("Ciudadana", ENTIDADES)).toBeNull();
  });
});

describe("cuándo cierra y cuándo se paga lo de hoy", () => {
  it("antes del cierre", () => {
    expect(cierreDeHoy("2026-12-22", 27)).toEqual({ cierra: "2026-12-27", enDias: 5, paga: "2027-01" });
  });
  it("después del cierre, con fin de año", () => {
    expect(cierreDeHoy("2026-12-22", 18)).toEqual({ cierra: "2027-01-18", enDias: 27, paga: "2027-02" });
  });
  it("el día del cierre cierra hoy", () => {
    expect(cierreDeHoy("2026-12-22", 22)).toMatchObject({ enDias: 0, paga: "2027-01" });
  });
  it("cierre 31 en un mes corto es el último día", () => {
    expect(cierreDeHoy("2027-02-28", 31)).toEqual({ cierra: "2027-02-28", enDias: 0, paga: "2027-03" });
    expect(cierreDeHoy("2026-11-05", 31)).toMatchObject({ cierra: "2026-11-30", paga: "2026-12" });
  });
});

describe("el mes de entrada", () => {
  const meses = ["2026-12", "2027-01"];
  it("sin vencimiento es el actual", () => {
    expect(mesDeEntrada("2026-12-22", undefined, meses)).toBe("2026-12");
  });
  it("con el vencimiento pasado es el siguiente", () => {
    expect(mesDeEntrada("2026-12-22", 10, meses)).toBe("2027-01");
    expect(mesDeEntrada("2026-12-10", 10, meses)).toBe("2026-12");
  });
  it("saltea los meses sin pagos", () => {
    expect(mesDeEntrada("2026-12-22", undefined, ["2027-02"])).toBe("2027-02");
    expect(mesDeEntrada("2026-12-22", undefined, [])).toBe("2026-12");
  });
});

describe("la promo del súper de tu tarjeta", () => {
  // 22-12-2026 es martes.
  const HOY = "2026-12-22";
  const promo = (resto: Partial<PromoBancaria>): PromoBancaria => ({
    id: "p", cadenas: ["Coto"], entidad: "Banco Ciudad", medio: "credito", segmento: null, dias: ["martes"], porcentaje: 25, tipo: "descuento",
    canal: "sucursal", tope: 30000, tope_periodo: "mes", compra_minima: null, rubros: null, acumula: "no", vigente_desde: "2026-12-01",
    vigente_hasta: "2026-12-31", fuente: "", revisada: "2026-12-01", ...resto,
  });
  const buscar = (promos: PromoBancaria[], segmentos: string[] = []) =>
    promoDeLaTarjeta(promos, "Banco Ciudad", ["Coto", "Dia"], { entidades: [], segmentos }, HOY);

  it("la de hoy", () => {
    expect(buscar([promo({})])).toMatchObject({ enDias: 0, cadenas: ["Coto"] });
  });
  it("si hoy no hay, la del próximo día", () => {
    expect(buscar([promo({ dias: ["lunes"] })])).toMatchObject({ enDias: 6, dia: "lunes" });
  });
  it("una que vence antes de ese día no aparece", () => {
    expect(buscar([promo({ dias: ["lunes"], vigente_hasta: "2026-12-27" })])).toBeNull();
  });
  it("ni débito ni QR, ni otro banco, ni otra zona", () => {
    expect(buscar([promo({ medio: "debito" }), promo({ medio: "qr" }), promo({ entidad: "Naranja X" }), promo({ cadenas: ["Carrefour"] })])).toBeNull();
  });
  it("la de un plan que no marcaste cede ante una que sí podés usar", () => {
    const plan = promo({ id: "plan", segmento: "Plan sueldo", porcentaje: 35 });
    const comun = promo({ id: "comun", dias: ["jueves"], porcentaje: 10 });
    expect(buscar([plan, comun])!.promo.id).toBe("comun");
    expect(buscar([plan, comun], ["Plan sueldo"])!.promo.id).toBe("plan");
    expect(buscar([plan])!.promo.id).toBe("plan");
  });
});
