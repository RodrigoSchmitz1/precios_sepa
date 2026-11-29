import { describe, expect, it } from "vitest";
import type { PromoBancaria, TotalCadenaLista } from "../types";
import { cifraConTarjeta, conCadenasDePantalla, costoFinal, mejorDiaDeCadena, opcionesDelDia } from "./promosBancarias";

/* La cifra con tu tarjeta (openspec diseno-v2). */

const fila = (cadena: string, total: number): TotalCadenaLista => ({ cadena, total, productos_con_precio: 12, completa: true, faltan: [] });
const promo = (c: Partial<PromoBancaria>): PromoBancaria => ({
  id: "x", cadenas: ["Market (Carrefour)"], entidad: "Carrefour Banco (Cuenta Digital)", medio: "debito", segmento: null, dias: ["viernes"],
  porcentaje: 15, tipo: "descuento", canal: "sucursal", tope: null, tope_periodo: null, compra_minima: null, rubros: null, acumula: "si",
  vigente_desde: "2026-11-01", vigente_hasta: "2026-11-30", fuente: "https://www.carrefour.com.ar/descuentos-bancarios", revisada: "2026-11-27",
  ...c,
});

const COMPLETAS = [fila("Día", 54619), fila("Market (Carrefour)", 56767), fila("Coto", 57212)];
const CUENTA_DIGITAL = { entidades: ["Carrefour Banco (Cuenta Digital)"], segmentos: [] };

describe("cifraConTarjeta", () => {
  it("un viernes con Cuenta Digital, Market a $ 48.252 le gana a Día a $ 54.619", () => {
    const r = cifraConTarjeta(COMPLETAS, [promo({})], CUENTA_DIGITAL)!;
    expect(r.conTarjeta).toBe(true);
    expect(r.mejor.cadena.cadena).toBe("Market (Carrefour)");
    expect(r.mejor.pago?.pagaEnCaja).toBe(48252);
    expect(r.sinPromo.cadena).toBe("Día");
  });

  it("sin tarjetas marcadas no aplica ninguna promo: queda la más barata", () => {
    const r = cifraConTarjeta(COMPLETAS, [promo({})], { entidades: [], segmentos: [] })!;
    expect(r.conTarjeta).toBe(false);
    expect(r.mejor.cadena.cadena).toBe("Día");
    expect(r.mejor.final).toBe(54619);
  });

  it("una promo de una tarjeta que no tenés no cuenta", () => {
    const r = cifraConTarjeta(COMPLETAS, [promo({ entidad: "Mercado Pago" })], CUENTA_DIGITAL)!;
    expect(r.conTarjeta).toBe(false);
  });

  it("sin cadenas completas no hay cifra", () => {
    expect(cifraConTarjeta([], [], null)).toBeNull();
  });
});

describe("opcionesDelDia", () => {
  it("ordena por costo final: un reintegro con tope cuenta lo que devuelve", () => {
    const reintegro = promo({ cadenas: ["Coto"], entidad: "MODO", porcentaje: 20, tipo: "reintegro", tope: 10000 });
    const tarjetas = { entidades: ["MODO"], segmentos: [] };
    const [primera, segunda] = opcionesDelDia(COMPLETAS, [reintegro], tarjetas);
    expect(primera.cadena.cadena).toBe("Coto");
    expect(costoFinal(primera.pago!)).toBe(47212);
    expect(primera.pago!.pagaEnCaja).toBe(57212);
    expect(segunda.cadena.cadena).toBe("Día");
  });
});

describe("mejorDiaDeCadena", () => {
  it("Carrefour con Mercado Pago conviene los jueves", () => {
    const promos = [
      promo({ cadenas: ["Carrefour"], entidad: "Mercado Pago", dias: ["jueves"], porcentaje: 15 }),
      promo({ cadenas: ["Carrefour"], entidad: "Mercado Pago", dias: ["lunes"], porcentaje: 5 }),
    ];
    const r = mejorDiaDeCadena(57111, "Carrefour", promos, { entidades: ["Mercado Pago"], segmentos: [] })!;
    expect(r.dia).toBe("jueves");
    expect(r.pago.pagaEnCaja).toBe(48544);
  });

  it("sin tarjetas no hay mejor día", () => {
    expect(mejorDiaDeCadena(1000, "Carrefour", [promo({})], null)).toBeNull();
  });

  it("los nombres de SEPA pasan a los de pantalla", () => {
    expect(conCadenasDePantalla([promo({ cadenas: ["Dia"] })])[0].cadenas).toEqual(["Día"]);
  });
});
