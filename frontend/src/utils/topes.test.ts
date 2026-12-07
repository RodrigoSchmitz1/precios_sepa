import { describe, expect, it } from "vitest";
import type { Gasto, PromoBancaria } from "../types";
import { formatearPesos } from "./formato";
import { opcionesDeCadena, pagoConPromo, textoPlazo, textoTopeRestante, textoTopeUsado } from "./promosBancarias";
import { fechasDeAcreditacion, fotoDelGasto, lunesDe, periodoDe, reasignarTopes, sumarDias, topeRestante } from "./topes";

/* Tope restante y reintegro esperado (openspec tope-restante-y-reintegro-esperado). */

const promo = (cambios: Partial<PromoBancaria> = {}): PromoBancaria => ({
  id: "dia-dni",
  cadenas: ["Dia"],
  entidad: "Cuenta DNI",
  medio: "billetera",
  segmento: null,
  dias: ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"],
  porcentaje: 20,
  tipo: "reintegro",
  canal: "ambos",
  tope: 10000,
  tope_periodo: "semana",
  compra_minima: null,
  rubros: null,
  acumula: "no_se_sabe",
  vigente_desde: "2026-12-01",
  vigente_hasta: "2026-12-31",
  fuente: "https://www.bancoprovincia.com.ar/cuentadni",
  revisada: "2026-12-01",
  ...cambios,
});

let n = 0;
const gasto = (fecha: string, total: number, cambios: Partial<Gasto> = {}): Gasto => ({
  id: `g${++n}`,
  origen: "mano",
  cadena: "Dia",
  cadenas_sepa: ["Dia"],
  sucursal: null,
  fecha,
  comprobante: null,
  total,
  lineas: [],
  descuentos: [],
  creado: n,
  ...cambios,
});

const conPromo = (fecha: string, total: number, ahorro: number, cambios: Partial<Gasto> = {}): Gasto =>
  gasto(fecha, total, {
    pago: { entidad: "Cuenta DNI", tipo: "reintegro", porcentaje: 20, ahorro, promo_id: "dia-dni", tope: 10000, tope_periodo: "semana" },
    ...cambios,
  });

describe("fechas y periodos", () => {
  it("la semana va de lunes a domingo, también entre meses y años", () => {
    expect(lunesDe("2026-12-07")).toBe("2026-12-07"); // lunes
    expect(lunesDe("2026-12-13")).toBe("2026-12-07"); // domingo
    expect(lunesDe("2026-12-09")).toBe("2026-12-07");
    expect(lunesDe("2027-01-01")).toBe("2026-12-28"); // viernes
    expect(lunesDe("2026-11-01")).toBe("2026-10-26"); // domingo
  });

  it("claves de día, semana y mes", () => {
    expect(periodoDe("2026-12-09", "dia")).toBe("d:2026-12-09");
    expect(periodoDe("2026-12-09", "semana")).toBe("s:2026-12-07");
    expect(periodoDe("2026-12-09", "mes")).toBe("m:2026-12");
  });

  it("sumar días cruza el mes y el año", () => {
    expect(sumarDias("2026-11-28", 10)).toBe("2026-12-08");
    expect(sumarDias("2026-12-25", 30)).toBe("2027-01-24");
  });
});

describe("tope restante", () => {
  it("tope semanal usado en parte: quedan $ 2.000", () => {
    const gastos = [conPromo("2026-12-07", 40000, 8000)];
    expect(topeRestante(promo(), gastos, "2026-12-09", null, [promo()])).toBe(2000);
  });

  it("la semana empieza el lunes: el gasto del domingo no cuenta el lunes", () => {
    const gastos = [conPromo("2026-12-13", 60000, 10000)];
    expect(topeRestante(promo(), gastos, "2026-12-13", null, [promo()])).toBe(0);
    expect(topeRestante(promo(), gastos, "2026-12-14", null, [promo()])).toBe(10000);
  });

  it("el gasto de la pareja no consume tu tope", () => {
    const gastos = [conPromo("2026-12-07", 40000, 8000, { pago_de: "pareja" }), conPromo("2026-12-08", 5000, 1000, { pago_de: "yo" })];
    expect(topeRestante(promo(), gastos, "2026-12-09", "yo", [promo()])).toBe(9000);
    expect(topeRestante(promo(), gastos, "2026-12-09", "pareja", [promo()])).toBe(2000);
  });

  it("sin tope por período: null; sin gastos: el tope entero", () => {
    expect(topeRestante(promo({ tope_periodo: "compra" }), [], "2026-12-09", null, [])).toBeNull();
    expect(topeRestante(promo({ tope: null }), [], "2026-12-09", null, [])).toBeNull();
    expect(topeRestante(promo({ tope: 15000, tope_periodo: "mes" }), [], "2026-12-09", null, [])).toBe(15000);
  });

  it("un gasto viejo se empareja solo si hay una única promo candidata", () => {
    const viejo = gasto("2026-12-07", 30000, { pago: { entidad: "Cuenta DNI", tipo: "reintegro", porcentaje: 20, ahorro: 6000 } });
    expect(fotoDelGasto(viejo, [promo()])?.promo_id).toBe("dia-dni");
    expect(topeRestante(promo(), [viejo], "2026-12-09", null, [promo()])).toBe(4000);
    const dos = [promo(), promo({ id: "dia-dni-2" })];
    expect(fotoDelGasto(viejo, dos)).toBeNull();
    expect(fotoDelGasto(viejo, [])).toBeNull();
  });
});

describe("pagoConPromo con tope restante", () => {
  const restante = (n: number | null) => () => n;

  it("toma lo que queda del tope", () => {
    const pago = pagoConPromo(40000, promo(), null, restante(2000));
    expect(pago).toMatchObject({ estado: "ok", teDevuelven: 2000, topeAplicado: true, quedaDeTope: 2000 });
  });

  it("con el tope agotado no se ofrece como mejor opción", () => {
    expect(pagoConPromo(40000, promo(), null, restante(0))).toEqual({ estado: "tope-usado", periodo: "semana" });
    const { mejor, otras } = opcionesDeCadena(40000, "Dia", [promo()], null, false, restante(0));
    expect(mejor).toBeNull();
    expect(otras[0].pago.estado).toBe("tope-usado");
  });

  it("los textos: te quedan $ 2.000 de tope esta semana, y tope usado", () => {
    const pago = pagoConPromo(40000, promo(), null, restante(2000));
    if (pago.estado !== "ok") throw new Error("esperaba ok");
    expect(textoTopeRestante(promo(), pago, formatearPesos)).toBe("te quedan $ 2.000 de tope esta semana");
    const entero = pagoConPromo(40000, promo(), null, restante(10000));
    if (entero.estado !== "ok") throw new Error("esperaba ok");
    expect(textoTopeRestante(promo(), entero, formatearPesos)).toBeNull();
    expect(textoTopeUsado("semana")).toBe("tope de esta semana usado");
  });

  it("sin el dato se comporta como antes", () => {
    expect(pagoConPromo(40000, promo(), null)).toMatchObject({ estado: "ok", teDevuelven: 8000 });
    expect(pagoConPromo(60000, promo(), null, restante(null))).toMatchObject({ estado: "ok", teDevuelven: 10000 });
  });
});

describe("reasignar topes", () => {
  it("la segunda compra de la semana toma lo que dejó la primera, y borrar la primera la libera", () => {
    const lunes = conPromo("2026-12-07", 40000, 8000);
    const jueves = conPromo("2026-12-10", 30000, 6000);
    const { gastos, cambiados } = reasignarTopes([lunes, jueves], [promo()]);
    expect(cambiados).toEqual([jueves.id]);
    expect(gastos[1].pago?.ahorro).toBe(2000);
    const sinLunes = reasignarTopes([gastos[1]], [promo()]);
    expect(sinLunes.gastos[0].pago?.ahorro).toBe(6000);
  });

  it("editar el total de la primera compra recalcula la segunda", () => {
    const lunes = conPromo("2026-12-07", 40000, 8000);
    const jueves = conPromo("2026-12-10", 30000, 2000);
    const r = reasignarTopes([{ ...lunes, total: 20000 }, jueves], [promo()]);
    expect(r.gastos.map((g) => g.pago?.ahorro)).toEqual([4000, 6000]);
  });

  it("cada persona y cada semana van aparte", () => {
    const a = conPromo("2026-12-07", 60000, 10000, { pago_de: "yo" });
    const b = conPromo("2026-12-08", 60000, 10000, { pago_de: "pareja" });
    const c = conPromo("2026-12-14", 60000, 10000, { pago_de: "yo" });
    expect(reasignarTopes([a, b, c], [promo()]).cambiados).toEqual([]);
  });

  it("un gasto viejo emparejado resta pero no se toca", () => {
    const viejo = gasto("2026-12-07", 30000, { pago: { entidad: "Cuenta DNI", tipo: "reintegro", porcentaje: 20, ahorro: 6000 } });
    const nuevo = conPromo("2026-12-08", 30000, 6000);
    const r = reasignarTopes([viejo, nuevo], [promo()]);
    expect(r.cambiados).toEqual([nuevo.id]);
    expect(r.gastos[0]).toBe(viejo);
    expect(r.gastos[1].pago?.ahorro).toBe(4000);
  });
});

describe("plazo de acreditación", () => {
  it("con plazo en las bases y con el genérico", () => {
    expect(textoPlazo(promo({ acreditacion_dias: [7, 10] }))).toBe("7 a 10 días");
    expect(textoPlazo(promo())).toBe("10 a 30 días");
    expect(textoPlazo(promo({ acreditacion_dias: [1, 1] }))).toBe("1 día");
    expect(fechasDeAcreditacion("2026-11-28", promo())).toEqual({ acredita_desde: "2026-12-08", acredita_hasta: "2026-12-28" });
  });
});
