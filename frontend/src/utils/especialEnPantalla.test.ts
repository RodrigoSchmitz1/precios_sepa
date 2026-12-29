import { describe, expect, it } from "vitest";
import type { Especial, GastoEspecial } from "./especial";
import { cifraDeColumna, gastosEntreTodos, textoDeLasCuentas, viajeEnPantalla } from "./especialEnPantalla";

const plano = (t: string) => t.replace(/\u00a0/g, " ");

function viaje(nombres: string[], gastos: [monto: number, pago: number, entre?: number[]][] = [], pagos: [de: number, a: number, monto: number][] = []): Especial {
  const id = (i: number) => `p${i}`;
  return {
    id: "x",
    nombre: "Bariloche",
    cerrado: false,
    version: 1,
    participantes: nombres.map((nombre, i) => ({ id: id(i), nombre })),
    gastos: gastos.map(([monto, pago, entre], i): GastoEspecial => ({ id: `g${i}`, descripcion: "x", monto, fecha: "2027-01-01", pago_de: id(pago), entre: (entre ?? nombres.map((_, k) => k)).map(id), creado: i, actualizado: i })),
    pagos: pagos.map(([de, a, monto], i) => ({ id: `s${i}`, de: id(de), a: id(a), monto, fecha: "2027-01-02", creado: i })),
  };
}

const cuatro = ["Caro", "Juan", "Sofi", "Nico"];
const bariloche = viaje(cuatro, [[300000, 0], [84000, 1], [96400, 2], [72000, 1, [0, 1, 2]], [120000, 3]]);

describe("la respuesta de arriba", () => {
  it("te deben", () => {
    const v = viajeEnPantalla(bariloche, "p0");
    expect(v.respuesta.frase).toBe("Te deben");
    expect(v.respuesta.monto).toBeCloseTo(125900, 0);
  });

  it("debés a uno solo: dice a quién", () => {
    const v = viajeEnPantalla(viaje(["Caro", "Juan"], [[1000, 0]]), "p1");
    expect(v.respuesta).toEqual({ frase: "Le debés a Caro", monto: 500 });
  });

  it("debés a varios", () => {
    const v = viajeEnPantalla(viaje(["A", "B", "C"], [[600, 0, [0, 2]], [600, 1, [1, 2]]]), "p2");
    expect(v.respuesta).toEqual({ frase: "Debés", monto: 600 });
  });

  it("vos a mano y los demás no", () => {
    const v = viajeEnPantalla(viaje(["A", "B", "C"], [[1000, 0, [0, 1]]]), "p2");
    expect(v.respuesta).toEqual({ frase: "Vos ya estás a mano", monto: null });
  });

  it("todos a mano", () => {
    const v = viajeEnPantalla(viaje(["A", "B"], [[1000, 0]], [[1, 0, 500]]), "p1");
    expect(v.respuesta).toEqual({ frase: "Están todos a mano", monto: null });
    expect(v.pagos).toEqual([]);
  });

  it("una sola persona: no dice que están a mano ni arma columnas", () => {
    const v = viajeEnPantalla(viaje(["Caro"], [[300000, 0]]), "p0");
    expect(v.solo).toBe(true);
    expect(v.respuesta.frase).toBe("Falta que entren los demás");
    expect(v.columnas).toBeNull();
  });

  it("sin gastos", () => {
    const v = viajeEnPantalla(viaje(cuatro), "p0");
    expect(v.respuesta).toEqual({ frase: "Todavía no hay gastos", monto: null });
    expect(v.columnas).toBeNull();
  });

  it("sin saber quién sos", () => {
    const v = viajeEnPantalla(bariloche, null);
    expect(v.respuesta).toEqual({ frase: "Todavía falta quedar a mano", monto: null });
    expect(v.columnas!.columnas.map((c) => c.nombre)).not.toContain("Vos");
    expect(v.pagos.every((p) => !p.mio)).toBe(true);
  });
});

describe("los pagos", () => {
  it("los propios van primero, con lo que dice cada botón", () => {
    const v = viajeEnPantalla(bariloche, "p2");
    expect(v.pagos[0]).toMatchObject({ de: "p2", mio: true, texto: "Le pagás a Caro", boton: "Ya pagué", lectura: "Ya pagué a Caro" });
    expect(v.pagos.slice(1).every((p) => !p.mio && p.boton === "Ya pagó")).toBe(true);
  });

  it("a quien cobra le dice quién le paga", () => {
    const v = viajeEnPantalla(bariloche, "p0");
    expect(v.pagos[0].texto).toMatch(/ te paga$/);
    expect(plano(v.pagos[0].aviso)).toMatch(/ te pagó \$ /);
  });

  it("el mensaje para el grupo lleva cada pago", () => {
    const t = plano(textoDeLasCuentas(viaje(["Caro", "Sofía", "Juan"], [[300000, 0]])));
    expect(t).toBe("Bariloche: Sofía le paga $ 100.000 a Caro\nJuan le paga $ 100.000 a Caro");
  });
});

describe("las columnas", () => {
  it("van de quien puso de más a quien le falta, en una misma escala", () => {
    const { columnas } = viajeEnPantalla(bariloche, "p2").columnas!;
    expect(columnas[0]).toMatchObject({ nombre: "Caro", arriba: true, escala: 1, tono: "violeta", cifra: "125.900" });
    expect(columnas.find((c) => c.nombre === "Vos")).toMatchObject({ arriba: false, tono: "turquesa" });
    expect(plano(columnas.find((c) => c.nombre === "Vos")!.lectura)).toMatch(/^Vos: te falta poner \$ /);
  });

  it("al anotar un pago, vuelve a la línea sin cambiar de lugar y la otra baja", () => {
    const antes = viajeEnPantalla(bariloche, "p2");
    const pago = antes.pagos[0];
    const despues = viajeEnPantalla({ ...bariloche, pagos: [{ id: "s", de: pago.de, a: pago.a, monto: pago.monto, fecha: "2027-01-02", creado: 1 }] }, "p2");
    const ids = (v: typeof antes) => v.columnas!.columnas.map((c) => c.id);
    expect(ids(despues)).toEqual(ids(antes));
    expect(despues.columnas!.cero).toBe(antes.columnas!.cero);
    expect(despues.columnas!.columnas.find((c) => c.id === "p2")).toMatchObject({ escala: 0, cifra: "", arriba: false, lectura: "Vos: a mano" });
    expect(despues.columnas!.columnas[0].neto).toBeCloseTo(antes.columnas!.columnas[0].neto - pago.monto, 2);
  });

  it("con 8 personas entran cinco, siempre la propia, y dice cuántas faltan", () => {
    const ocho = viaje(["A", "B", "C", "D", "E", "F", "G", "H"], [[80000, 0], [40000, 1], [100, 7]]);
    const c = viajeEnPantalla(ocho, "p7").columnas!;
    expect(c.columnas).toHaveLength(5);
    expect(c.columnas.map((x) => x.nombre)).toContain("Vos");
    expect(c.faltan).toBe(3);
  });

  it("más de un millón se abrevia", () => {
    expect(cifraDeColumna(1_234_567)).toBe("1,23 M");
    expect(cifraDeColumna(-2_000_000)).toBe("2 M");
    expect(cifraDeColumna(999_999.7)).toBe("1 M");
    expect(cifraDeColumna(999_000)).toBe("999.000");
    expect(viajeEnPantalla(viaje(["A", "B"], [[4_000_000, 0]]), "p0").columnas!.columnas[0].cifra).toBe("2 M");
  });
});

describe("los gastos que ya eran entre todos", () => {
  it("cuenta solo esos y lo que le tocaría a quien se suma", () => {
    expect(gastosEntreTodos(viaje(["Caro"], [[300000, 0]]))).toEqual({ cuantos: 1, leTocaria: 150000 });
    expect(gastosEntreTodos(bariloche).cuantos).toBe(4);
  });

  it("terminado no pregunta", () => {
    expect(gastosEntreTodos({ ...bariloche, cerrado: true }).cuantos).toBe(0);
  });
});
