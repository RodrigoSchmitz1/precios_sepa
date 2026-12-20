import { describe, expect, it } from "vitest";
import type { LineaGasto } from "../types";
import { corregirLinea, correrNombres, leerCantidad, pasarADescuento, sinNombre } from "./revisionDeTicket";

const linea = (descripcion: string, importe: number): LineaGasto => ({
  descripcion, cantidad: 1, precio_unitario: importe, importe, codigo: `c-${descripcion}`,
  id_producto: `p-${descripcion}`, nombre: `N ${descripcion}`, categoria: "Almacen", vinculo: "codigo",
});

// dia_3011 (18-12): el descuento leido como producto corrio los nombres.
const IMPORTES = [3900, 6020, 4450, 1260, 3190, 1895];
const CORRIDAS = ["PAN INTEGRAL", "CREM LIVIA", "25% CREMA LA SERENIS", "LECHE PROTEIN", "ALFAJOR", "CARAMELOS"].map((d, i) => linea(d, IMPORTES[i]));

describe("revisión del ticket", () => {
  it("cambiar el nombre desvincula", () => {
    const l = corregirLinea(linea("PAN", 100), { descripcion: "PAN LACTAL", cantidad: 1, importe: 100 });
    expect(l).toMatchObject({ descripcion: "PAN LACTAL", id_producto: null, nombre: null, codigo: null, categoria: "Otros", vinculo: "ninguno", importe: 100 });
  });

  it("cambiar cantidad o importe conserva el producto y recalcula el unitario", () => {
    const l = corregirLinea(linea("PAN", 100), { descripcion: "PAN", cantidad: 2, importe: 300 });
    expect(l).toMatchObject({ id_producto: "p-PAN", vinculo: "codigo", cantidad: 2, importe: 300, precio_unitario: 150 });
  });

  it("subir los nombres desde el tercero arregla el caso de seis renglones sin mover importes", () => {
    const l = correrNombres(CORRIDAS, 2, "arriba");
    expect(l.map((x) => x.descripcion)).toEqual(["PAN INTEGRAL", "CREM LIVIA", "LECHE PROTEIN", "ALFAJOR", "CARAMELOS", ""]);
    expect(l.map((x) => x.importe)).toEqual(IMPORTES);
    expect(l[2]).toMatchObject({ id_producto: "p-LECHE PROTEIN", codigo: "c-LECHE PROTEIN" });
    expect(l[5]).toMatchObject({ id_producto: null, vinculo: "ninguno" });
    expect(sinNombre(l)).toBe(1);
  });

  it("bajar los nombres deja el elegido vacío y descarta el último", () => {
    const l = correrNombres(CORRIDAS, 4, "abajo");
    expect(l.map((x) => x.descripcion).slice(3)).toEqual(["LECHE PROTEIN", "", "ALFAJOR"]);
    expect(l.map((x) => x.importe)).toEqual(IMPORTES);
  });

  it("pasar a descuento saca el renglón y lo suma en positivo", () => {
    const r = pasarADescuento([linea("PAN", 100), linea("25% CREMA", -1505)], [], 1);
    expect(r.lineas).toHaveLength(1);
    expect(r.descuentos).toEqual([{ descripcion: "25% CREMA", importe: 1505 }]);
  });

  it("lee cantidades con coma y tres decimales", () => {
    expect(leerCantidad("0,755", 1)).toBe(0.755);
    expect(leerCantidad("", 2)).toBe(2);
    expect(leerCantidad("abc", 2)).toBe(2);
  });
});
