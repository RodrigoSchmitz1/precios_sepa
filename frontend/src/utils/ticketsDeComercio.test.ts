// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { Gasto, LineaGasto } from "../types";
import { editarGastoAMano, gastoDeComercio, puedeEditarseAMano, yaCargado } from "./gastos";
import { memoriaDeGastos } from "./memoriaDeGastos";
import { porRubro, productosDeRubro, productosDelMes, resumirMes } from "./resumenGastos";
import {
  MAXIMO_RUBROS,
  RUBROS_NO_SUPER,
  agregarRubro,
  guardarRubros,
  leerRubros,
  nombreSugerido,
  normalizarNombre,
  renombrarRubro,
  rubroParaVolverAAgregar,
  rubroPropuesto,
  volverAAgregar,
} from "./rubrosNoSuper";

/* Tickets de otros comercios (openspec tickets-de-otros-comercios). */

beforeEach(() => window.localStorage.clear());

const guardado = (rubro: string, nombre: string, total = 1000, comprobante: string | null = null, fecha = "2026-12-12"): Gasto =>
  gastoDeComercio({ rubro, nombre, fecha, total, comprobante }, 1);

const propuesto = (nombre: string | null, tipo_comercio: Parameters<typeof rubroPropuesto>[0]["tipo_comercio"], gastos: Gasto[] = []) =>
  rubroPropuesto({ nombre, tipo_comercio }, leerRubros(), memoriaDeGastos(gastos));

describe("rubro propuesto", () => {
  it("sin memoria, sale del tipo de comercio", () => {
    expect(propuesto("Farmacia Sur", "farmacia")).toBe("salud");
    expect(propuesto(null, "carniceria")).toBe("carniceria");
  });

  it("lo de la última vez en ese comercio le gana al tipo, con o sin sufijo societario", () => {
    const gastos = [guardado("delivery", "Carnicería Don Pepe")];
    expect(propuesto("CARNICERIA DON PEPE S.R.L.", "carniceria", gastos)).toBe("delivery");
  });

  it("kiosco, panadería y otro se preguntan", () => {
    expect(propuesto("Kiosco Lalo", "kiosco")).toBeNull();
    expect(propuesto("La Espiga", "panaderia")).toBeNull();
    expect(propuesto("X", "otro")).toBeNull();
  });

  it("un rubro sacado de la lista no se propone", () => {
    guardarRubros(leerRubros().filter((r) => r.clave !== "carniceria"));
    expect(propuesto("Don Pepe", "carniceria")).toBeNull();
    expect(propuesto("Don Pepe", "carniceria", [guardado("carniceria", "Don Pepe")])).toBeNull();
  });

  it("nunca propone Otros gastos, ni porque la última vez fue ese", () => {
    expect(propuesto("Lo de Ana", "otro", [guardado("otros", "Lo de Ana")])).toBeNull();
    expect(propuesto("Farmacia Sur", "farmacia", [guardado("otros", "Farmacia Sur")])).toBe("salud");
  });

  it("el nombre sugerido para un rubro nuevo", () => {
    expect(nombreSugerido({ tipo_comercio: "kiosco", rubro_sugerido: null })).toBe("Kiosco");
    expect(nombreSugerido({ tipo_comercio: "otro", rubro_sugerido: "Librería" })).toBe("Librería");
    expect(nombreSugerido({ tipo_comercio: "otro", rubro_sugerido: null })).toBe("");
  });
});

describe("comparar nombres de comercios", () => {
  it("saca el sufijo societario y nada más", () => {
    expect(normalizarNombre("CARNICERIA DON PEPE S.R.L.")).toBe(normalizarNombre("Carnicería Don Pepe"));
    expect(normalizarNombre("Frutas del Sur, S.A.")).toBe("frutas del sur");
    expect(normalizarNombre("Verduras SAS")).toBe("verduras");
    expect(normalizarNombre("Casa Rosa")).toBe("casa rosa");
    expect(normalizarNombre("La Casa")).toBe("la casa");
    expect(normalizarNombre("SA")).toBe("sa");
  });
});

describe("volver a agregar Carnicería o Verdulería", () => {
  it("usuario nuevo: ya vienen en la lista", () => {
    expect(leerRubros().map((r) => r.nombre)).toEqual(expect.arrayContaining(["Carnicería", "Verdulería"]));
    expect(rubroParaVolverAAgregar("carniceria", leerRubros())).toBeNull();
  });

  it("si falta se ofrece, y queda antes de Otros gastos con su clave", () => {
    const sin = RUBROS_NO_SUPER.filter((r) => r.clave !== "verduleria");
    const rubro = rubroParaVolverAAgregar("verduleria", [...sin])!;
    expect(volverAAgregar([...sin], rubro).slice(-2).map((r) => r.clave)).toEqual(["verduleria", "otros"]);
  });

  it("no se ofrece con la lista llena, con un rubro propio de ese nombre ni para otros tipos", () => {
    const sin = RUBROS_NO_SUPER.filter((r) => r.clave !== "carniceria");
    let llena = [...sin];
    for (let i = 0; llena.length < MAXIMO_RUBROS; i++) llena = agregarRubro(llena, `Rubro ${i}`, "📌", `x${i}`)!;
    expect(rubroParaVolverAAgregar("carniceria", llena)).toBeNull();
    expect(rubroParaVolverAAgregar("carniceria", agregarRubro([...sin], "Carniceria", "📌", "y")!)).toBeNull();
    expect(rubroParaVolverAAgregar("farmacia", sin.filter((r) => r.clave !== "salud"))).toBeNull();
  });
});

describe("Carnicería y Verdulería en los rubros del súper", () => {
  const corte: LineaGasto = {
    descripcion: "ASADO", cantidad: 1, precio_unitario: 15000, importe: 15000, codigo: null, id_producto: "1", nombre: "ASADO",
    categoria: "Carne vacuna", vinculo: "codigo",
  };
  const coto: Gasto = {
    id: "c", origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha: "2026-12-10", comprobante: null,
    total: 15000, lineas: [corte], descuentos: [], creado: 0,
  };
  const gastos = [coto, guardado("carniceria", "Carnicería Don Pepe", 18400)];
  const mapa = { "Carne vacuna": "Carnes" };
  const filas = () => porRubro(resumirMes(gastos, "2026-12").porCategoria, mapa);

  it("suman en Carnes: $ 15.000 + $ 18.400 = $ 33.400, sin fila aparte", () => {
    expect(filas()).toEqual([{ nombre: "Carnes", total: 33400 }]);
  });

  it("adentro están los productos y un renglón por comercio", () => {
    const productos = productosDelMes(gastos, mapa);
    expect(productos).toHaveLength(1);
    expect(productosDeRubro(productos, "Carnes", ["Carnes"], gastos).map((p) => [p.nombre, p.total])).toEqual([
      ["Carnicería Don Pepe", 18400],
      ["ASADO", 15000],
    ]);
  });

  it("con el rubro renombrado sigue sumando por la clave", () => {
    guardarRubros(renombrarRubro(leerRubros(), "carniceria", "Lo del carnicero", "🥩"));
    expect(filas()).toEqual([{ nombre: "Carnes", total: 33400 }]);
  });

  it("la verdulería va a Verdulería y frutas", () => {
    const filasV = porRubro(resumirMes([guardado("verduleria", "El Tano", 9300)], "2026-12").porCategoria, mapa);
    expect(filasV).toEqual([{ nombre: "Verdulería y frutas", total: 9300 }]);
  });
});

describe("un ticket de comercio no se carga dos veces", () => {
  const nuevo = { nombre: "Verdulería El Tano", comprobante: null, fecha: "2026-12-13", total: 9300 };

  it("sin comprobante: por comercio, fecha y total", () => {
    const g = guardado("verduleria", "VERDULERIA EL TANO", 9300, null, "2026-12-13");
    expect(yaCargado([g], nuevo)).toBe(g);
    expect(yaCargado([g], { ...nuevo, total: 9400 })).toBeNull();
    expect(yaCargado([g], { ...nuevo, fecha: "2026-12-14" })).toBeNull();
    expect(yaCargado([g], { ...nuevo, nombre: "Otra" })).toBeNull();
  });

  it("con comprobante manda el comprobante", () => {
    const g = guardado("carniceria", "Don Pepe", 100, "0001-457");
    expect(yaCargado([g], { ...nuevo, comprobante: "0001-457" })).toBe(g);
    expect(yaCargado([g], { nombre: "Don Pepe", comprobante: "0001-458", fecha: "2026-12-12", total: 100 })).toBeNull();
  });
});

describe("editar un gasto de otro comercio", () => {
  const g = guardado("carniceria", "Don Pepe", 18400, "0001-457");
  const cambios = { rubro: "salidas", cadena: "Don Pepe", descripcion: "Don Pepe", fecha: "2026-12-11", total: 18000 };

  it("se edita, y sigue siendo de foto con su comprobante", () => {
    expect(puedeEditarseAMano(g)).toBe(true);
    expect(editarGastoAMano(g, cambios, 5)).toMatchObject({ id: g.id, origen: "foto", rubro: "salidas", total: 18000, comprobante: "0001-457", actualizado: 5 });
  });

  it("pasado al súper queda como anotado a mano y se puede volver a editar", () => {
    const alSuper = editarGastoAMano(g, { ...cambios, rubro: null, cadena: "Coto" });
    expect(alSuper).toMatchObject({ origen: "mano", rubro: null, cadena: "Coto" });
    expect(puedeEditarseAMano(alSuper)).toBe(true);
  });
});
