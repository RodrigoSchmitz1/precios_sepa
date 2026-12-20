import { describe, expect, it } from "vitest";
import type { Gasto, PromoBancaria } from "../types";
import { ahorroDelMes, ahorroDelTicket, pagoDelGasto, podiasAhorrar } from "./ahorroDelMes";
import { sumarDias } from "./topes";

/* Lo que ahorraste y con qué pagaste (openspec diseno-v2). */

const promo = (c: Partial<PromoBancaria>): PromoBancaria => ({
  id: "cd", cadenas: ["Carrefour", "Market (Carrefour)"], entidad: "Carrefour Banco (Cuenta Digital)", medio: "debito", segmento: null,
  dias: ["viernes"], porcentaje: 15, tipo: "descuento", canal: "sucursal", tope: null, tope_periodo: null, compra_minima: null, rubros: null,
  acumula: "si", vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://www.carrefour.com.ar/descuentos-bancarios", revisada: "2026-11-27",
  ...c,
});
const gasto = (c: Partial<Gasto>): Gasto => ({
  id: "g", origen: "mano", cadena: "Carrefour", cadenas_sepa: [], sucursal: null, fecha: "2026-11-27", comprobante: null,
  total: 15902, lineas: [], descuentos: [], creado: 0, ...c,
});

describe("pagoDelGasto", () => {
  it("Cuenta Digital un viernes en Carrefour: 15 % de $ 15.902 son $ 2.385", () => {
    expect(pagoDelGasto(gasto({}), "Carrefour Banco (Cuenta Digital)", [promo({})], null)).toMatchObject({
      entidad: "Carrefour Banco (Cuenta Digital)", tipo: "descuento", porcentaje: 15, ahorro: 2385,
    });
  });

  it("guarda la foto de la promo y, si es reintegro, cuándo se espera (tope-restante-y-reintegro-esperado)", () => {
    const p = promo({ tipo: "reintegro", tope: 10000, tope_periodo: "semana", acreditacion_dias: [7, 10] });
    const pago = pagoDelGasto(gasto({}), "Carrefour Banco (Cuenta Digital)", [p], null);
    expect(pago).toMatchObject({ promo_id: p.id, tope: 10000, tope_periodo: "semana", ahorro: 2385 });
    expect(pago?.acredita_desde).toBe(sumarDias(gasto({}).fecha, 7));
    expect(pago?.acredita_hasta).toBe(sumarDias(gasto({}).fecha, 10));
  });

  it("la segunda compra de la semana toma lo que dejó la primera", () => {
    const p = promo({ tipo: "reintegro", tope: 3000, tope_periodo: "semana" });
    const antes = gasto({ id: "antes", pago: { entidad: "Carrefour Banco (Cuenta Digital)", tipo: "reintegro", porcentaje: 15, ahorro: 2000, promo_id: p.id, tope: 3000, tope_periodo: "semana" } });
    const pago = pagoDelGasto(gasto({ id: "nuevo" }), "Carrefour Banco (Cuenta Digital)", [p], null, [antes]);
    expect(pago?.ahorro).toBe(1000);
  });

  it("otro día, otra cadena o fuera de vigencia no hay ahorro", () => {
    expect(pagoDelGasto(gasto({ fecha: "2026-11-26" }), "Carrefour Banco (Cuenta Digital)", [promo({})], null)).toBeUndefined();
    expect(pagoDelGasto(gasto({ cadena: "Coto" }), "Carrefour Banco (Cuenta Digital)", [promo({})], null)).toBeUndefined();
    expect(pagoDelGasto(gasto({ fecha: "2026-12-04" }), "Carrefour Banco (Cuenta Digital)", [promo({})], null)).toBeUndefined();
  });

  it("el tope y la compra mínima se respetan", () => {
    expect(pagoDelGasto(gasto({}), "Carrefour Banco (Cuenta Digital)", [promo({ tope: 1000 })], null)?.ahorro).toBe(1000);
    expect(pagoDelGasto(gasto({}), "Carrefour Banco (Cuenta Digital)", [promo({ compra_minima: 20000 })], null)).toBeUndefined();
  });

  it("reconoce la cadena por el nombre de SEPA del ticket", () => {
    const g = gasto({ cadena: "CARREFOUR MARKET", cadenas_sepa: ["Market (Carrefour)"] });
    expect(pagoDelGasto(g, "Carrefour Banco (Cuenta Digital)", [promo({})], null)?.ahorro).toBe(2385);
  });
});

describe("ahorroDelMes", () => {
  it("suma los descuentos de los tickets y el ahorro del banco guardado", () => {
    const r = ahorroDelMes([
      gasto({ origen: "foto", descuentos: [{ descripcion: "promo", importe: 2994 }] }),
      gasto({ pago: { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 4310 } }),
    ]);
    expect(r).toEqual({ gondola: 2994, banco: 4310, zona: 0, total: 7304, conPago: 1 });
  });

  it("un reintegro marcado como que no llegó no es ahorro", () => {
    const pago = { entidad: "MODO", tipo: "reintegro" as const, porcentaje: 20, ahorro: 4310 };
    const r = ahorroDelMes([gasto({ pago: { ...pago, recibido: "no" } }), gasto({ pago: { ...pago, recibido: "si" } }), gasto({ pago })]);
    expect(r).toEqual({ gondola: 0, banco: 8620, zona: 0, total: 8620, conPago: 3 });
  });
});

describe("podiasAhorrar", () => {
  it("la diferencia con la cadena más barata y la mejor promo de ese día", () => {
    const g = gasto({ origen: "foto", fecha: "2026-11-27" });
    const comparacion = { estado: "ok" as const, pagado: 20000, cadena: "Market (Carrefour)", total: 18000, diferencia: 2000, esLaMisma: false };
    const tarjetas = { entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] };
    // En Market eran $ 18.000 y con 15 % en caja, $ 15.300: podías ahorrar $ 4.700.
    expect(podiasAhorrar([{ gasto: g, comparacion }], [promo({})], tarjetas)).toBe(4700);
    expect(podiasAhorrar([{ gasto: g, comparacion }], [promo({})], null)).toBe(2000);
  });

  it("con el reintegro sin llegar, pagaste el total entero", () => {
    const g = gasto({ origen: "foto", pago: { entidad: "MODO", tipo: "reintegro", porcentaje: 20, ahorro: 4000, recibido: "no" } });
    const comparacion = { estado: "ok" as const, pagado: 20000, cadena: "Market (Carrefour)", total: 18000, diferencia: 2000, esLaMisma: false };
    expect(podiasAhorrar([{ gasto: g, comparacion }], [], null)).toBe(2000);
  });

  it("sin tickets comparables no hay número", () => {
    expect(podiasAhorrar([], [], null)).toBeNull();
  });
});

describe("el ahorro de un ticket (ahorro-por-ticket)", () => {
  const comparacion = { cara: { cadena: "Vea", total: 39500 }, barata: { cadena: "Coto", total: 33700 }, pagado: 36000, productos: 2, productos_del_ticket: 2 };
  const pago = { entidad: "Galicia", tipo: "reintegro" as const, porcentaje: 20, ahorro: 2000 };
  const ticket = gasto({ origen: "foto", descuentos: [{ descripcion: "PROMO", importe: 1500 }], comparacion, pago });

  it("suma la zona, los descuentos y el banco", () => {
    expect(ahorroDelTicket(ticket)).toEqual({ gondola: 1500, banco: 2000, zona: 3500, total: 7000 });
    expect(ahorroDelMes([ticket, gasto({})])).toEqual({ gondola: 1500, banco: 2000, zona: 3500, total: 7000, conPago: 1 });
  });

  it("comprar en la más cara suma cero y no resta de las promos", () => {
    expect(ahorroDelTicket({ ...ticket, comparacion: { ...comparacion, pagado: 41000 } })).toMatchObject({ zona: 0, total: 3500 });
  });

  it("un reintegro que no llegó no suma", () => {
    expect(ahorroDelTicket({ ...ticket, pago: { ...pago, recibido: "no" } }).total).toBe(5000);
  });

  it("un ticket viejo, sin comparación, suma solo sus promos", () => {
    expect(ahorroDelTicket({ ...ticket, comparacion: undefined })).toMatchObject({ zona: 0, total: 3500 });
  });
});
