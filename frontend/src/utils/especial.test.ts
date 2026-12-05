// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { frasesDelSaldo } from "./saldoHogar";
import { leerMisEspeciales, linkDelEspecial, olvidarEspecial, recordarEspecial, saldoDelEspecial, type Especial } from "./especial";

/* Gastos especiales (openspec gasto-especial): saldo y lista del teléfono. */

const P = [
  { id: "ro", nombre: "Rodrigo" },
  { id: "so", nombre: "Sofía" },
  { id: "ju", nombre: "Juan" },
];
const CABANA = { id: "g1", descripcion: "Cabaña", monto: 300000, fecha: "2027-01-10", pago_de: "ro", entre: ["ro", "so", "ju"], creado: 1, actualizado: 1 };
const CENA = { id: "g2", descripcion: "Cena", monto: 60000, fecha: "2027-01-11", pago_de: "ju", entre: ["ju", "so"], creado: 2, actualizado: 2 };
const base: Pick<Especial, "participantes" | "gastos" | "pagos"> = { participantes: P, gastos: [], pagos: [] };

beforeEach(() => window.localStorage.clear());

describe("Saldo del gasto especial", () => {
  it("la cabaña: a cada uno le tocan $ 100.000", () => {
    const s = saldoDelEspecial({ ...base, gastos: [CABANA] });
    expect(s.miembros.map((m) => m.leTocaba)).toEqual([100000, 100000, 100000]);
    expect(s.miembros[0].puso).toBe(300000);
  });

  it("la cena solo entre Juan y Sofía: a Rodrigo nada", () => {
    const s = saldoDelEspecial({ ...base, gastos: [CENA] });
    expect(s.miembros.map((m) => m.leTocaba)).toEqual([0, 30000, 30000]);
  });

  it("después de la cabaña y la cena: Sofía le paga 130.000 y Juan 70.000 a Rodrigo", () => {
    const s = saldoDelEspecial({ ...base, gastos: [CABANA, CENA] });
    expect(frasesDelSaldo(s).map((f) => f.replace(/\s/g, " "))).toEqual(["Sofía le paga $ 130.000 a Rodrigo", "Juan le paga $ 70.000 a Rodrigo"]);
  });

  it("saldar saca ese pago de la lista", () => {
    const s = saldoDelEspecial({ ...base, gastos: [CABANA, CENA], pagos: [{ id: "p1", de: "so", a: "ro", monto: 130000, fecha: "2027-01-20", creado: 3 }] });
    expect(s.pagos).toEqual([{ de: "ju", a: "ro", monto: 70000 }]);
  });

  it("sin gastos están a mano; el redondeo cierra en centavos", () => {
    expect(saldoDelEspecial(base).aMano).toBe(true);
    const s = saldoDelEspecial({ ...base, gastos: [{ ...CABANA, monto: 100 }] });
    expect(Math.round(s.miembros.reduce((a, m) => a + m.neto, 0) * 100)).toBe(0);
  });
});

describe("La lista del teléfono", () => {
  it("recuerda, actualiza sin perder quién sos y olvida", () => {
    recordarEspecial({ id: "a", clave: "k", nombre: "Bariloche", yo: "ro" }, 1);
    recordarEspecial({ id: "b", clave: "k2", nombre: "Cena" }, 2);
    recordarEspecial({ id: "a", clave: "k", nombre: "Bariloche 2027", cerrado: true }, 3);
    const lista = leerMisEspeciales();
    expect(lista.map((e) => e.id)).toEqual(["a", "b"]);
    expect(lista[0]).toMatchObject({ nombre: "Bariloche 2027", yo: "ro", cerrado: true });
    olvidarEspecial("a");
    expect(leerMisEspeciales().map((e) => e.id)).toEqual(["b"]);
  });

  it("el link lleva la clave después del #", () => {
    expect(linkDelEspecial("abc", "clave", "https://changuito.ar")).toBe("https://changuito.ar/especial/abc#clave");
  });
});
