/// <reference types="node" />
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { guardarEleccion, leerEleccion, olvidarEleccion } from "./compraElegida";
import { compraEnDos } from "./compraEnDos";
import { gondolaDe, GONDOLAS, tieneGondola } from "./gondolas";
import { cifraDeLista, topeDeFaltantes, type ProductoCotizado } from "./listaEnZona";

/* Las reglas de Mi compra (openspec mi-compra-con-buscar). */

const producto = (id: string, precios: Record<string, number>, cantidad = 1): ProductoCotizado => ({ id_producto: id, cantidad, precios });

function cadenas(productos: ProductoCotizado[], nombres: string[]) {
  return nombres.map((cadena) => {
    const faltan = productos.filter((p) => p.precios![cadena] === undefined).map((p) => p.id_producto);
    const total = productos.reduce((s, p) => s + (p.precios![cadena] ?? 0) * p.cantidad, 0);
    return { cadena, total, productos_con_precio: productos.length - faltan.length, completa: faltan.length === 0, faltan };
  });
}
const cifra = (productos: ProductoCotizado[], nombres: string[]) => cifraDeLista(cadenas(productos, nombres), { productos, noEnZona: [] })!;

describe("dónde conviene", () => {
  const lista = [producto("yerba", { A: 3000, B: 3500 }), producto("aceite", { A: 4000, B: 4200 }), producto("azucar", { B: 1200 })];

  it("a la que le falta uno compite sumando lo que cuesta conseguirlo, y su total es lo que tiene", () => {
    const c = cifra(lista, ["A", "B"]);
    expect(c.barata).toMatchObject({ cadena: "A", total: 7000 });
    expect(c.faltan).toEqual(["azucar"]);
    // Contra B, con los mismos dos productos.
    expect(c.siguiente).toEqual({ cadena: "B", total: 7700 });
    expect(c.diferencia).toBe(700);
  });

  it("faltar no abarata: si lo que falta se come la diferencia, gana la completa", () => {
    const c = cifra([producto("yerba", { A: 3000, B: 3100 }), producto("azucar", { B: 1200 }), producto("vino", { A: 900, B: 800 })], ["A", "B"]);
    expect(c.barata.cadena).toBe("A");
    const caro = cifra([producto("yerba", { A: 3600, B: 3100 }), producto("azucar", { B: 1200 })], ["A", "B"]);
    expect(caro.barata.cadena).toBe("B");
  });

  it("con más faltantes que el tope va después, aunque salga mucho menos", () => {
    const c = cifra([producto("1", { A: 1, B: 100 }), producto("2", { B: 100 }), producto("3", { B: 100 })], ["A", "B"]);
    expect(c.barata.cadena).toBe("B");
    expect(c.orden[1].fuera).toBe(true);
  });

  it("el tope es 1, o el 10 % en listas de más de 10", () => {
    expect([1, 10, 11, 20, 50].map(topeDeFaltantes)).toEqual([1, 1, 1, 2, 5]);
  });

  it("lo que no vende ninguna cadena de la zona no cuenta", () => {
    const productos = [producto("yerba", { A: 3000, B: 3500 }), producto("raro", {})];
    const c = cifraDeLista(cadenas(productos, ["A", "B"]), { productos, noEnZona: ["raro"] })!;
    expect(c.barata.cadena).toBe("A");
    expect(c.faltan).toEqual([]);
  });

  it("menos del 5 % es casi lo mismo, y sin los mismos productos no hay diferencia", () => {
    expect(cifra([producto("1", { A: 100, B: 104 })], ["A", "B"]).comparacion).toBe("casi_igual");
    expect(cifra([producto("1", { A: 100 })], ["A", "B"]).diferencia).toBe(0);
  });
});

describe("compra en dos", () => {
  const lista = [producto("1", { A: 10, B: 20 }), producto("2", { A: 30, B: 15 }), producto("3", { A: 5, B: 9 })];

  it("cubre todo, cada cosa donde sale menos, y dice cuánto menos", () => {
    const dos = compraEnDos(lista, ["A", "B"], 45)!;
    expect(dos.partes.flatMap((p) => p.ids).sort()).toEqual(["1", "2", "3"]);
    expect(dos.partes[0]).toEqual({ cadena: "A", ids: ["1", "3"], total: 15 });
    expect(dos).toMatchObject({ total: 30, ahorro: 15 });
  });

  it("no se ofrece si no sale menos o si entre las dos no está todo", () => {
    expect(compraEnDos(lista, ["A", "B"], 30)).toBeNull();
    expect(compraEnDos([producto("1", { A: 10 }), producto("2", { C: 1 })], ["A", "B"], 100)).toBeNull();
  });

  it("con 50 productos y 8 cadenas se calcula en el teléfono sin demora", () => {
    const nombres = [..."ABCDEFGH"];
    const muchos = Array.from({ length: 50 }, (_, i) => producto(String(i), Object.fromEntries(nombres.map((n, j) => [n, 100 + ((i * 7 + j * 13) % 40)]))));
    compraEnDos(muchos, nombres, 1e9);
    const antes = performance.now();
    compraEnDos(muchos, nombres, 1e9);
    expect(performance.now() - antes).toBeLessThan(5);
  });
});

describe("góndolas", () => {
  it("ninguna categoría de la API queda sin góndola", () => {
    const fuente = readFileSync("../api/interpretar_canasta.py", "utf8").replace(/\r/g, "");
    const bloque = fuente.slice(fuente.indexOf("\nCATEGORIAS"), fuente.indexOf("\n}\n", fuente.indexOf("\nCATEGORIAS")));
    const categorias = [...bloque.matchAll(/^\s{4}"([^"]+)"\s*:/gm)].map((m) => m[1]);
    expect(categorias.length).toBeGreaterThan(50);
    expect(categorias.filter((c) => !tieneGondola(c))).toEqual([]);
  });

  it("lo frío va al final y lo desconocido no se pierde", () => {
    expect(GONDOLAS[GONDOLAS.length - 1]).toBe("Heladera");
    expect(gondolaDe("Yogur")).toBe("Heladera");
    expect(gondolaDe(null)).toBe("Otros");
  });
});

describe("el súper elegido", () => {
  beforeEach(() => {
    const datos = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v), removeItem: (k: string) => datos.delete(k) },
    };
  });

  it("se recuerda en la misma zona y se olvida al cambiarla", () => {
    guardarEleccion("Palermo", { cadenas: ["Día"] });
    expect(leerEleccion("Palermo")).toEqual({ cadenas: ["Día"] });
    expect(leerEleccion("Rosario")).toBeNull();
    expect(leerEleccion("Palermo")).toBeNull();
  });

  it("se olvida al terminar o vaciar", () => {
    guardarEleccion("Palermo", { cadenas: ["Día", "Coto"] });
    olvidarEleccion();
    expect(leerEleccion("Palermo")).toBeNull();
  });
});
