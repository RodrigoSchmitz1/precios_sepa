// @vitest-environment jsdom
import { Tag } from "lucide-react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { filasGastos } from "./excelGastos";
import { gastoNoSuper, tituloDelGasto } from "./gastos";
import { iconoDeRubro } from "./iconosRubro";
import { porRubro, resumirMes } from "./resumenGastos";
import {
  MAXIMO_RUBROS,
  RUBROS_NO_SUPER,
  agregarRubro,
  guardarRubros,
  leerRubros,
  nombreRubroNoSuper,
  problemaDelNombre,
  renombrarRubro,
  sacarRubro,
} from "./rubrosNoSuper";

/* Rubros propios (openspec gastos-compartidos, tareas 1.6 y 1.7). */

beforeEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("tus rubros", () => {
  it("sin lista guardada valen los 11 por defecto; una lista rota también", () => {
    expect(leerRubros().map((r) => r.clave)).toEqual(RUBROS_NO_SUPER.map((r) => r.clave));
    window.localStorage.setItem("changuito.rubros.v1", "{no es json");
    expect(leerRubros()).toHaveLength(11);
  });

  it("Otros gastos vuelve si falta, y un rubro desconocido se ve como Otros gastos", () => {
    guardarRubros([{ clave: "alquiler", nombre: "Alquiler", icono: "🏠" }]);
    expect(leerRubros().map((r) => r.clave)).toEqual(["alquiler", "otros"]);
    expect(nombreRubroNoSuper("propio-que-no-esta")).toBe("Otros gastos");
  });

  it("renombrar cambia el nombre en los gastos anteriores, en el resumen y en el Excel", () => {
    const pedido = gastoNoSuper("delivery", "2026-11-12", 8000, "Pizza");
    guardarRubros(renombrarRubro(leerRubros(), "delivery", "Pedidos", "🛵"));
    expect(tituloDelGasto(pedido)).toBe("Pedidos · Pizza");
    expect(porRubro(resumirMes([pedido], "2026-11").porCategoria, { Almacen: "Almacén" }).map((f) => f.nombre)).toEqual(["Pedidos"]);
    expect(filasGastos([pedido])[1][1]).toBe("Pedidos · Pizza");
  });

  it("agregar va antes de Otros gastos, con su ícono, y tiene tope", () => {
    const lista = agregarRubro(leerRubros(), " Gimnasio ", "🏋️", "x1")!;
    guardarRubros(lista);
    expect(lista.at(-2)).toEqual({ clave: "propio-x1", nombre: "Gimnasio", icono: "🏋️" });
    expect(lista.at(-1)!.clave).toBe("otros");
    expect(iconoDeRubro("Gimnasio")).toBe(Tag);
    let llena = leerRubros();
    for (let i = llena.length; i < MAXIMO_RUBROS; i++) llena = agregarRubro(llena, `R${i}`, "🧾", `n${i}`)!;
    expect(agregarRubro(llena, "Uno más", "🧾")).toBeNull();
  });

  it("nombres: ni vacíos, ni largos, ni repetidos (sin mayúsculas ni tildes), ni Súper, ni un rubro del súper", () => {
    const lista = leerRubros();
    expect(problemaDelNombre("  ", lista, [])).toBe("Escribí un nombre.");
    expect(problemaDelNombre("x".repeat(31), lista, [])).toContain("hasta 30");
    expect(problemaDelNombre("servicios", lista, [])).toBe("Ya hay un rubro con ese nombre.");
    expect(problemaDelNombre("SALUD", lista, [])).toBe("Ya hay un rubro con ese nombre.");
    expect(problemaDelNombre("super", lista, [])).toContain("Súper");
    expect(problemaDelNombre("Almacen", lista, ["Almacén"])).toContain("productos del súper");
    // Renombrar un rubro con su propio nombre (otro ícono) sí se puede.
    expect(problemaDelNombre("Salud", lista, [], "salud")).toBeNull();
    expect(problemaDelNombre("Gimnasio", lista, ["Almacén"])).toBeNull();
  });

  it("sacar un rubro pasa sus gastos a Otros gastos sin tocar montos; Otros gastos no se saca", () => {
    const gastos = [gastoNoSuper("salud", "2026-11-01", 1000, null), gastoNoSuper("salud", "2026-11-02", 2000, null), gastoNoSuper("alquiler", "2026-11-03", 5000, null)];
    const r = sacarRubro(leerRubros(), gastos, "salud", 99);
    expect(r.lista.some((x) => x.clave === "salud")).toBe(false);
    expect(r.gastos.map((g) => [g.rubro, g.total])).toEqual([["otros", 1000], ["otros", 2000], ["alquiler", 5000]]);
    expect(r.gastos[0].actualizado).toBe(99);
    expect(resumirMes(r.gastos, "2026-11").total).toBe(8000);
    expect(sacarRubro(leerRubros(), gastos, "otros").lista).toHaveLength(11);
  });

  it("sin almacenamiento, guardar dice que no se pudo y leer no rompe", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
    expect(leerRubros()).toHaveLength(11);
    expect(guardarRubros([])).toBe(false);
  });
});
