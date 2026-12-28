// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { obtenerNutricionDelProducto } from "../api/client";
import type { NutricionProducto } from "../types";
import NutricionDelProducto from "./NutricionDelProducto";

/* La nutricion en el detalle de un producto (openspec nutricion-por-peso). */

vi.mock("../api/client", () => ({ obtenerNutricionDelProducto: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CON_TABLA: NutricionProducto = {
  id_producto: "1", unidad_normalizada: "g", tabla: { kcal: 62, proteinas: 3 },
  por_nutriente: { proteina: 1500, kcal: 250, fibra: null }, cadena: "Día", precio_por_kilo: 5000, fecha: "2026-12-15",
  alternativas: [{
    tipo: "proteina", id_producto: "2", descripcion: "YOGUR PROTEICO", marca: null, categoria: "Yogur",
    cantidad_normalizada: 1000, unidad_normalizada: "g", cadena: "Coto", precio: 4800, precio_por_kilo: 4800,
    valor: 6, valor_actual: 3,
  }],
};

let contenedor: HTMLDivElement;
let raiz: Root;
const elegir = vi.fn();

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

async function mostrar() {
  await act(async () => raiz.render(<NutricionDelProducto idProducto="1" onElegir={elegir} />));
  await act(async () => {});
  return (contenedor.textContent ?? "").replace(/[\u00a0\u202f]/g, " ");
}

describe("Nutrición en el detalle", () => {
  it("con tabla muestra los valores, la proteína y la alternativa, que se puede abrir", async () => {
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue(CON_TABLA);
    const texto = await mostrar();
    expect(texto).toContain("$ 1.500 cada 10 g de proteína en Día");
    expect(texto).toContain("Cada 100 g");
    expect(texto).toContain("Calorías62");
    expect(texto).not.toContain("Azúcar");
    expect(texto).toContain("Por el mismo precio por kilo: Yogur proteico, con el doble de proteína");
    expect(texto).toContain("Open Food Facts");
    await act(async () => contenedor.querySelector<HTMLButtonElement>("button.otra")!.click());
    expect(elegir).toHaveBeenCalledWith("2");
  });

  it("sin tabla lo dice y no muestra valores", async () => {
    vi.mocked(obtenerNutricionDelProducto).mockResolvedValue({ ...CON_TABLA, tabla: null, por_nutriente: null, alternativas: [] });
    const texto = await mostrar();
    expect(texto).toContain("Todavía no tenemos su tabla nutricional");
    expect(texto).not.toContain("Calorías");
  });

  it("si la llamada falla no muestra nada", async () => {
    vi.mocked(obtenerNutricionDelProducto).mockRejectedValue(new Error("x"));
    expect(await mostrar()).toBe("");
  });
});
