// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  buscarRepetido,
  CLAVE_TARJETA,
  cuotaDelMes,
  guardarTarjeta,
  leerTarjeta,
  montosDeCuotas,
  nombreDelMes,
  primeraCuotaSegunCierre,
  proximosPagos,
  sumarMeses,
  type ConsumoTarjeta,
  type TarjetaCredito,
} from "./tarjetaCredito";

/* La tarjeta de credito (openspec tarjeta-de-credito): los escenarios de la spec. */

const VISA: TarjetaCredito = { id: "visa", nombre: "Visa Galicia", cierre: 25 };
const MASTER: TarjetaCredito = { id: "master", nombre: "Master", cierre: 5 };

function consumo(parcial: Partial<ConsumoTarjeta>): ConsumoTarjeta {
  return {
    id: Math.random().toString(36),
    tarjeta: "visa",
    fecha: "2026-12-10",
    comercio: "Algo",
    moneda: "ARS",
    total: 1000,
    cuotas: 1,
    primera_cuota: "2027-01",
    creado: 1,
    actualizado: 1,
    ...parcial,
  };
}

beforeEach(() => window.localStorage.clear());

describe("En qué mes se paga cada cuota", () => {
  it("compra antes del cierre: 3 cuotas en enero, febrero y marzo", () => {
    const primera = primeraCuotaSegunCierre("2026-12-10", 25);
    expect(primera).toBe("2027-01");
    const c = consumo({ primera_cuota: primera, cuotas: 3 });
    expect(["2027-01", "2027-02", "2027-03", "2027-04"].map((m) => cuotaDelMes(c, m))).toEqual([1, 2, 3, null]);
  });

  it("el día de cierre entra en el resumen de ese mes", () => {
    expect(primeraCuotaSegunCierre("2026-12-25", 25)).toBe("2027-01");
  });

  it("compra después del cierre: se paga en febrero", () => {
    expect(primeraCuotaSegunCierre("2026-12-28", 25)).toBe("2027-02");
  });

  it("cierre 31 en un mes de 30 días cuenta el último día", () => {
    expect(primeraCuotaSegunCierre("2026-11-30", 31)).toBe("2026-12");
    expect(primeraCuotaSegunCierre("2027-02-28", 30)).toBe("2027-03");
    expect(primeraCuotaSegunCierre("2028-02-29", 31)).toBe("2028-03");
  });

  it("los meses cruzan de año sin Date", () => {
    expect(sumarMeses("2026-12", 1)).toBe("2027-01");
    expect(sumarMeses("2026-01", -1)).toBe("2025-12");
    expect(sumarMeses("2026-08", 23)).toBe("2028-07");
  });
});

describe("Cuotas", () => {
  it("una heladera de $ 600.000 en 6 cuotas son 6 de $ 100.000", () => {
    expect(montosDeCuotas(600000, 6)).toEqual([100000, 100000, 100000, 100000, 100000, 100000]);
  });

  it("el resto del redondeo va en la primera y la suma da exacto", () => {
    const m = montosDeCuotas(1000, 3);
    expect(m).toEqual([333.34, 333.33, 333.33]);
    expect(Math.round(m.reduce((a, b) => a + b, 0) * 100)).toBe(100000);
  });
});

describe("Lo que viene", () => {
  it("tres meses con cuotas: heladera en 6 y vuelo en 3 desde enero", () => {
    const heladera = consumo({ comercio: "Heladera", total: 600000, cuotas: 6 });
    const vuelo = consumo({ comercio: "Vuelo", total: 300000, cuotas: 3 });
    const meses = proximosPagos([heladera, vuelo], [VISA], "2026-12");
    expect(meses.map((m) => [m.mes, m.pesos])).toEqual([
      ["2027-01", 200000],
      ["2027-02", 200000],
      ["2027-03", 200000],
      ["2027-04", 100000],
      ["2027-05", 100000],
      ["2027-06", 100000],
    ]);
    expect(meses[2].terminan.map((c) => c.comercio)).toEqual(["Vuelo"]);
    expect(meses[5].terminan.map((c) => c.comercio)).toEqual(["Heladera"]);
    expect(meses[1].cuotas.find((q) => q.consumo === heladera)?.numero).toBe(2);
  });

  it("una compra vieja muestra solo las cuotas que faltan desde el mes actual", () => {
    const primera = primeraCuotaSegunCierre("2026-08-10", 25);
    const c = consumo({ fecha: "2026-08-10", primera_cuota: primera, cuotas: 12 });
    const meses = proximosPagos([c], [VISA], "2026-12");
    expect(meses[0].mes).toBe("2026-12");
    expect(meses[0].cuotas[0].numero).toBe(4);
    expect(meses.at(-1)!.mes).toBe("2027-08");
    expect(meses).toHaveLength(9);
  });

  it("los dólares van aparte, sin sumarse a los pesos", () => {
    const meses = proximosPagos([consumo({ total: 50000 }), consumo({ moneda: "USD", total: 20 })], [VISA], "2027-01");
    expect(meses[0]).toMatchObject({ pesos: 50000, dolares: 20 });
  });

  it("separa por tarjeta, en el orden de las tarjetas", () => {
    const meses = proximosPagos([consumo({ tarjeta: "master", total: 10 }), consumo({ total: 30 })], [VISA, MASTER], "2027-01");
    expect(meses[0].porTarjeta.map((t) => [t.tarjeta.nombre, t.pesos])).toEqual([
      ["Visa Galicia", 30],
      ["Master", 10],
    ]);
  });

  it("muestra hasta 12 meses y no suma los ya pagados", () => {
    const c = consumo({ primera_cuota: "2026-06", cuotas: 24 });
    const meses = proximosPagos([c], [VISA], "2026-12");
    expect(meses).toHaveLength(12);
    expect(meses[0].cuotas[0].numero).toBe(7);
  });

  it("corregir de 3 a 6 cuotas recalcula", () => {
    const c = consumo({ total: 600, cuotas: 3 });
    expect(proximosPagos([c], [VISA], "2027-01").map((m) => m.pesos)).toEqual([200, 200, 200]);
    expect(proximosPagos([{ ...c, cuotas: 6 }], [VISA], "2027-01").map((m) => m.pesos)).toEqual([100, 100, 100, 100, 100, 100]);
  });
});

describe("Repetidos", () => {
  const heladera = consumo({ id: "h", total: 600000, fecha: "2026-12-10" });

  it("misma tarjeta, fecha y monto es un posible repetido", () => {
    expect(buscarRepetido([heladera], { tarjeta: "visa", fecha: "2026-12-10", total: 600000, moneda: "ARS" })).toBe(heladera);
  });

  it("otra tarjeta, otra fecha u otra moneda no", () => {
    expect(buscarRepetido([heladera], { tarjeta: "master", fecha: "2026-12-10", total: 600000, moneda: "ARS" })).toBeNull();
    expect(buscarRepetido([heladera], { tarjeta: "visa", fecha: "2026-12-11", total: 600000, moneda: "ARS" })).toBeNull();
    expect(buscarRepetido([heladera], { tarjeta: "visa", fecha: "2026-12-10", total: 600000, moneda: "USD" })).toBeNull();
  });

  it("al editar no se compara consigo mismo", () => {
    expect(buscarRepetido([heladera], { tarjeta: "visa", fecha: "2026-12-10", total: 600000, moneda: "ARS" }, "h")).toBeNull();
  });
});

describe("Guardado en el teléfono", () => {
  it("guarda y lee", () => {
    const c = consumo({});
    expect(guardarTarjeta({ tarjetas: [VISA], consumos: [c], ultima_tarjeta: "visa" })).toBe(true);
    expect(leerTarjeta()).toEqual({ tarjetas: [VISA], consumos: [c], ultima_tarjeta: "visa" });
  });

  it("descarta lo roto sin tirar el resto", () => {
    window.localStorage.setItem(
      CLAVE_TARJETA,
      JSON.stringify({
        tarjetas: [VISA, { id: "x", nombre: "sin cierre" }],
        consumos: [consumo({ id: "bien" }), consumo({ id: "mal", cuotas: 40 }), consumo({ id: "huerfano", tarjeta: "x" }), { id: "nada" }],
        ultima_tarjeta: "x",
      }),
    );
    const d = leerTarjeta();
    expect(d.tarjetas).toEqual([VISA]);
    expect(d.consumos.map((c) => c.id)).toEqual(["bien"]);
    expect(d.ultima_tarjeta).toBeUndefined();
  });

  it("un JSON roto se lee vacío", () => {
    window.localStorage.setItem(CLAVE_TARJETA, "{roto");
    expect(leerTarjeta()).toEqual({ tarjetas: [], consumos: [] });
  });
});

describe("Nombre del mes", () => {
  it("sin el año si es el actual", () => {
    expect(nombreDelMes("2027-01", 2027)).toBe("enero");
    expect(nombreDelMes("2027-01", 2026)).toBe("enero 2027");
  });
});
