import { describe, expect, it } from "vitest";
import type { ItemLista, ProductoComparado, RenglonInterpretado } from "../types";
import { anotacionDeRenglones, cuantosEntran, seLeeComoDictado } from "./dictado";

/* De lo dictado a la lista (openspec dictar-la-lista). */

function producto(id: string, descripcion: string, categoria = "Varios"): ProductoComparado {
  return {
    id_producto: id,
    descripcion,
    marca: null,
    categoria,
    cadenas: 10,
    empresas: 8,
    precio_mas_bajo: 1000,
    precio_mas_alto: 1500,
    diferencia_pct: 50,
    cantidad_normalizada: null,
    unidad_normalizada: null,
    cadenas_descartadas: 0,
    extremos_respaldados: true,
  };
}

function renglon(texto: string, busqueda: string, cantidad: number, candidatos: ProductoComparado[]): RenglonInterpretado {
  return { texto, busqueda, cantidad, candidatos };
}

describe("anotacionDeRenglones", () => {
  it("anota el primer candidato con la cantidad y lo pedido", () => {
    const r = anotacionDeRenglones([
      renglon("dos leches", "leches", 2, [producto("1", "LECHE ENTERA 1L", "Leche")]),
      renglon("un paquete de fideos", "fideos", 1, [producto("2", "FIDEOS SPAGHETTI 500G", "Fideos"), producto("3", "OTRO")]),
    ]);
    expect(r.items.map((i) => [i.id_producto, i.cantidad, i.pedido, i.categoria])).toEqual([
      ["1", 2, "Leches", "Leche"],
      ["2", 1, "Fideos", "Fideos"],
    ]);
    expect(r.noEncontrados).toEqual([]);
  });

  it("lo que no se encontró queda aparte, tal como se dijo", () => {
    const r = anotacionDeRenglones([renglon("yerba", "yerba", 1, [producto("1", "YERBA")]), renglon("xzqw", "xzqw", 1, [])]);
    expect(r.items).toHaveLength(1);
    expect(r.noEncontrados).toEqual(["xzqw"]);
  });

  it("el mismo producto dicho dos veces se anota una vez, con la cantidad mayor", () => {
    const leche = producto("1", "LECHE");
    const r = anotacionDeRenglones([renglon("leche", "leche", 1, [leche]), renglon("tres leches", "leches", 3, [leche])]);
    expect(r.items.map((i) => [i.id_producto, i.cantidad])).toEqual([["1", 3]]);
  });
});

describe("cuantosEntran", () => {
  const item = (id: string): ItemLista => ({ id_producto: id, nombre: id, cantidad: 1 });

  it("sin tope, entran todos", () => {
    expect(cuantosEntran([item("a")], [item("b"), item("a")])).toEqual({ nuevos: 2, afuera: 0 });
  });

  it("con la lista casi llena, dice cuántos quedaron afuera", () => {
    const llena = Array.from({ length: 49 }, (_, i) => item(String(i)));
    expect(cuantosEntran(llena, [item("x"), item("y"), item("z")])).toEqual({ nuevos: 1, afuera: 2 });
  });
});

describe("seLeeComoDictado", () => {
  it("un renglón sí, varios renglones no", () => {
    expect(seLeeComoDictado("leche fideos yerba")).toBe(true);
    expect(seLeeComoDictado("2 leches\nyerba")).toBe(false);
    expect(seLeeComoDictado("  leche\n")).toBe(true);
  });
});
