// @vitest-environment jsdom
import { House, ShoppingCart, Tag } from "lucide-react";
import { beforeEach, describe, expect, it } from "vitest";
import type { Gasto, LineaGasto } from "../types";
import { compraHabitual } from "./compraHabitual";
import { filasGastos } from "./excelGastos";
import { editarGastoAMano, gastoAMano, gastoNoSuper, guardarGastos, leerGastos, nombreRubroNoSuper, soloSuper, tituloDelGasto } from "./gastos";
import { comprasPorSuper, porRubro, resumirMes, textoInformeDelMes } from "./resumenGastos";

/* Gastos que no son del súper (openspec gastos-compartidos, sección 1). */

const linea = (id: string, importe: number): LineaGasto => ({
  descripcion: id.toUpperCase(), cantidad: 1, precio_unitario: importe, importe, codigo: id, id_producto: id, nombre: id, categoria: "Almacen", vinculo: "codigo",
});

const ticket = (id: string, fecha: string, lineas: LineaGasto[]): Gasto => ({
  id, origen: "foto", cadena: "Coto", cadenas_sepa: ["Coto"], sucursal: null, fecha, comprobante: id,
  total: lineas.reduce((s, l) => s + l.importe, 0), lineas, descuentos: [], creado: 0,
});

beforeEach(() => window.localStorage.clear());

describe("gastos que no son del súper", () => {
  it("se guardan y se leen junto con los viejos, sin rubro", () => {
    const viejo = gastoAMano("Coto", "2026-11-20", 1000, 1);
    const alquiler = gastoNoSuper("alquiler", "2026-11-01", 450000, "  Depto  ", 2);
    guardarGastos([viejo, alquiler]);
    const leidos = leerGastos();
    expect(leidos).toHaveLength(2);
    expect(leidos[1]).toMatchObject({ rubro: "alquiler", descripcion: "Depto", cadena: "", origen: "mano" });
    expect(soloSuper(leidos).map((g) => g.id)).toEqual([viejo.id]);
  });

  it("título: el rubro con su detalle; un rubro desconocido va a Otros gastos", () => {
    expect(tituloDelGasto(gastoNoSuper("servicios", "2026-11-01", 1, "Luz"))).toBe("Servicios · Luz");
    expect(tituloDelGasto(gastoNoSuper("alquiler", "2026-11-01", 1, ""))).toBe("Alquiler y expensas");
    expect(tituloDelGasto(gastoAMano("Día", "2026-11-01", 1))).toBe("Día");
    expect(nombreRubroNoSuper("inventado")).toBe("Otros gastos");
  });

  it("$ 90.000 de súper y $ 450.000 de alquiler: el mes suma $ 540.000, el súper solo $ 90.000", () => {
    const gastos = [gastoAMano("Coto", "2026-11-10", 90000), gastoNoSuper("alquiler", "2026-11-01", 450000, null)];
    const r = resumirMes(gastos, "2026-11");
    expect(r.total).toBe(540000);
    expect(r.totalSuper).toBe(90000);
    expect(r.totalOtros).toBe(450000);
    expect(r.porSuper).toEqual([{ nombre: "Coto", total: 90000 }]);
    expect(r.porCategoria).toContainEqual({ nombre: "fuera:alquiler", total: 450000 });
    expect([...comprasPorSuper(gastos).keys()]).toEqual(["Coto"]);
  });

  it("En qué gastaste: el rubro de afuera con su nombre, aparte de los del súper", () => {
    const r = resumirMes([gastoAMano("Coto", "2026-11-10", 90000), gastoNoSuper("mascotas", "2026-11-02", 30000, null)], "2026-11");
    const filas = porRubro(r.porCategoria, { Almacen: "Almacén" });
    expect(filas.map((f) => f.nombre)).toEqual(["Veterinaria y mascotas", "Sin detalle"]);
  });

  it("el informe dice cuánto fue del súper y no elige un rubro de afuera como categoría principal", () => {
    const gastos = [ticket("a", "2026-11-05", [linea("yerba", 60000)]), gastoNoSuper("alquiler", "2026-11-01", 450000, null)];
    const texto = textoInformeDelMes(resumirMes(gastos, "2026-11")).replaceAll(String.fromCharCode(160), " ");
    expect(texto).toContain("$ 510.000 ($ 60.000 en el súper)");
    expect(texto).toContain("Almacen");
    expect(texto).not.toContain("alquiler");
  });

  it("la compra habitual ignora los gastos que no son del súper", () => {
    const fuera = (id: string, fecha: string): Gasto => ({ ...ticket(id, fecha, [linea("x", 1), linea("y", 1), linea("z", 1)]), rubro: "otros" });
    expect(compraHabitual([fuera("1", "2026-11-20"), fuera("2", "2026-11-10")], "2026-11-24")).toEqual([]);
  });

  it("el Excel nombra el rubro y dice que no es del súper", () => {
    const filas = filasGastos([gastoNoSuper("servicios", "2026-11-03", 25000, "Gas")]);
    expect(filas[0][1]).toBe("Súper o rubro");
    expect(filas[1]).toEqual(["03/11/2026", "Servicios · Gas", 25000, 0, "Anotado a mano (no es del súper)"]);
  });
});

describe("ícono de los rubros de afuera", () => {
  it("cada rubro con su ícono, sin pisar Otros del súper", async () => {
    const { iconoDeRubro } = await import("./iconosRubro");
    expect(iconoDeRubro("Alquiler y expensas")).toBe(House);
    expect(iconoDeRubro("Otros")).toBe(ShoppingCart);
    expect(iconoDeRubro("Otros gastos")).toBe(Tag);
  });
});

/* Editar un gasto anotado a mano (bug del 05-12: no se podía corregir el monto de un alquiler). */
describe("editar un gasto a mano", () => {
  it("cambia monto, rubro y detalle; conserva id, creado y quién pagó", () => {
    const alquiler = { ...gastoNoSuper("alquiler", "2026-11-01", 450000, "Depto", 2), pago_de: "ro", reparto: { ro: 50, so: 50 } };
    const editado = editarGastoAMano(alquiler, { rubro: "servicios", cadena: "ignorado", descripcion: "  Luz ", fecha: "2026-11-03", total: 480000.5 }, 9);
    expect(editado).toMatchObject({
      id: alquiler.id, creado: 2, origen: "mano", rubro: "servicios", cadena: "", descripcion: "Luz", fecha: "2026-11-03", total: 480000.5,
      pago_de: "ro", reparto: { ro: 50, so: 50 }, actualizado: 9,
    });
    expect(alquiler.total).toBe(450000);
  });

  it("de súper a otro rubro deja de ser del súper y pierde el ahorro del banco; al revés, pierde el detalle", () => {
    const delSuper = { ...gastoAMano("Coto", "2026-11-20", 1000, 1), pago: { entidad: "X", tipo: "descuento" as const, porcentaje: 10, ahorro: 100 } };
    const aServicios = editarGastoAMano(delSuper, { rubro: "servicios", cadena: "Coto", descripcion: null, fecha: "2026-11-20", total: 1000 });
    expect(soloSuper([aServicios])).toEqual([]);
    expect(aServicios.pago).toBeUndefined();
    expect(aServicios.cadena).toBe("");
    const alSuper = editarGastoAMano(gastoNoSuper("otros", "2026-11-01", 500, "Regalo"), { rubro: null, cadena: " Día ", descripcion: "Regalo", fecha: "2026-11-01", total: 500 });
    expect(alSuper).toMatchObject({ rubro: null, cadena: "Día", descripcion: null });
    expect(tituloDelGasto(alSuper)).toBe("Día");
  });

  it("un gasto de foto no se edita a mano: su total sale de las líneas", () => {
    expect(() => editarGastoAMano(ticket("t", "2026-11-01", [linea("a", 100)]), { rubro: null, cadena: "Coto", descripcion: null, fecha: "2026-11-01", total: 1 })).toThrow();
  });
});
