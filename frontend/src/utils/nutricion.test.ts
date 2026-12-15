import { describe, expect, it } from "vitest";
import type { AlternativaNutricional } from "../types";
import { cada100, compararValores, entradaAlternativa, filasDeTabla, precioDelNutriente } from "./nutricion";

const limpio = (t: string) => t.replace(/[\u00a0\u202f]/g, " ");

describe("compararValores", () => {
  it.each([
    ["proteina", 6, 3, "el doble de proteína"],
    ["proteina", 9, 3, "el triple de proteína"],
    ["proteina", 7, 3, "más del doble de proteína"],
    ["proteina", 12, 3, "más del triple de proteína"],
    ["proteina", 4.2, 3, "un 40% más de proteína"],
    ["proteina", 5, 0, "5 g de proteína contra 0 g"],
    ["azucar", 6, 12, "la mitad de azúcar"],
    ["azucar", 2, 12, "menos de la mitad de azúcar"],
    ["azucar", 0, 12, "0 g de azúcar"],
    ["azucar", 7.2, 12, "un 40% menos de azúcar"],
  ] as const)("%s %d contra %d: %s", (tipo, valor, actual, texto) => {
    expect(compararValores(tipo, valor, actual)).toBe(texto);
  });
});

describe("formato", () => {
  it("el precio de un nutriente va en pesos enteros", () => {
    expect(limpio(precioDelNutriente(411.76, "proteina"))).toBe("$ 412 cada 10 g");
    expect(limpio(precioDelNutriente(1234.2, "kcal"))).toBe("$ 1.234 cada 100 kcal");
  });

  it("los líquidos van cada 100 ml", () => {
    expect([cada100("cc"), cada100("g"), cada100("unidad"), cada100(null)]).toEqual([
      "cada 100 ml", "cada 100 g", "cada 100 g o 100 ml", "cada 100 g o 100 ml",
    ]);
  });

  it("la tabla usa coma decimal y no inventa lo que falta", () => {
    expect(filasDeTabla({ kcal: 62, proteinas: 3.1, sodio: 40 })).toEqual([
      { nombre: "Calorías", valor: "62 kcal" },
      { nombre: "Proteínas", valor: "3,1 g" },
      { nombre: "Sodio", valor: "40 mg" },
    ]);
  });

  it("dice que es más barato solo si la diferencia se nota", () => {
    const a = (precio_por_kilo: number, unidad_normalizada = "g") =>
      ({ precio_por_kilo, unidad_normalizada }) as AlternativaNutricional;
    expect(entradaAlternativa(a(4800), 5000)).toBe("Por el mismo precio por kilo");
    expect(entradaAlternativa(a(3000, "cc"), 5000)).toBe("Más barato por litro");
  });
});
